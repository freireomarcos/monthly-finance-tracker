using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Rules;
using MonthlyFinance.Features.Incomes;
using MonthlyFinance.Features.MonthlyBills;
using MonthlyFinance.Tests.Support;
using Microsoft.Extensions.Logging.Abstractions;

namespace MonthlyFinance.Tests.Handlers;

public class MonthHandlersTests
{
    private static readonly Guid User = Guid.NewGuid();
    private static readonly Guid Other = Guid.NewGuid();
    private static readonly DateOnly Dec = new(2026, 12, 1);
    private static readonly DateOnly Jan = new(2027, 1, 1);

    private readonly FakeStore _store = new();
    private readonly FakeMonthlyBillRepository _bills;
    private readonly FakeUserBillRepository _userBills;
    private readonly FakeIncomeRepository _incomes;
    private readonly MonthGuard _guard;

    public MonthHandlersTests()
    {
        _bills = new FakeMonthlyBillRepository(_store);
        _userBills = new FakeUserBillRepository(_store);
        _incomes = new FakeIncomeRepository(_store);
        _guard = new MonthGuard(_bills);
    }

    private OpenMonthHandler OpenHandler()
    {
        var time = new FixedTimeProvider(new DateTimeOffset(2026, 12, 23, 10, 0, 0, TimeSpan.Zero));
        return new OpenMonthHandler(_bills, _userBills, _incomes, time, NullLogger<OpenMonthHandler>.Instance);
    }

    [Fact]
    public async Task Open_first_month_uses_current_month_and_default_amounts()
    {
        _store.AddUserBill(User, "Internet", 105m);
        _store.AddUserBill(User, "Antiga", 50m, active: false);

        var result = await OpenHandler().Handle(User, CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal(Dec, result.Value);
        var created = Assert.Single(_store.MonthlyBills);
        Assert.Equal(105m, created.PlannedAmount);
    }

    [Fact]
    public async Task Open_first_month_without_active_bills_fails()
    {
        var result = await OpenHandler().Handle(User, CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Equal(OpenMonthHandler.NoActiveBillsMessage, result.Errors[0].Message);
    }

    [Fact]
    public async Task Open_next_month_clones_planned_and_incomes_but_not_payments_or_inactive_bills()
    {
        var kept = _store.AddUserBill(User, "Internet", 105m);
        var inactive = _store.AddUserBill(User, "Escola", 800m);
        var internet = _store.AddMonthlyBill(kept, Dec, 120m);
        internet.Notes = "reajuste";
        internet.Payments.Add(new Payment { Id = Guid.NewGuid(), MonthlyBillId = internet.Id, Amount = 120m });
        _store.AddMonthlyBill(inactive, Dec, 800m);
        inactive.IsActive = false;
        _store.Incomes.Add(new Income { Id = Guid.NewGuid(), UserId = User, Competence = Dec, Description = "Salário", Amount = 5000m });

        var result = await OpenHandler().Handle(User, CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal(Jan, result.Value);
        var cloned = Assert.Single(_store.MonthlyBills, b => b.Competence == Jan);
        Assert.Equal(kept.Id, cloned.UserBillId);
        Assert.Equal(120m, cloned.PlannedAmount);
        Assert.Empty(cloned.Payments);
        Assert.Null(cloned.Notes);
        var income = Assert.Single(_store.Incomes, i => i.Competence == Jan);
        Assert.Equal(5000m, income.Amount);
        Assert.Single(_store.Incomes, i => i.Competence == Dec);
    }

    [Fact]
    public async Task Register_payment_in_latest_month_succeeds_and_changes_status()
    {
        var bill = _store.AddMonthlyBill(_store.AddUserBill(User, "Internet", 100m), Dec, 100m);
        var handler = new RegisterPaymentHandler(_bills, new FakeCatalogReadPort(), new RegisterPaymentRequestValidator());

        var result = await handler.Handle(User, bill.Id, new RegisterPaymentRequest(40m, new DateOnly(2027, 1, 5), 1, null), CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal(BillStatus.Partial, BillStatusRules.StatusOf(bill.PlannedAmount, bill.PaidAmount()));
    }

    [Fact]
    public async Task Register_payment_is_rejected_when_the_bill_is_already_settled()
    {
        var bill = _store.AddMonthlyBill(_store.AddUserBill(User, "Internet", 100m), Dec, 100m);
        var handler = new RegisterPaymentHandler(_bills, new FakeCatalogReadPort(), new RegisterPaymentRequestValidator());
        var date = new DateOnly(2027, 1, 5);

        Assert.True((await handler.Handle(User, bill.Id, new RegisterPaymentRequest(100m, date, 1, null), CancellationToken.None)).IsSuccess);
        var again = await handler.Handle(User, bill.Id, new RegisterPaymentRequest(100m, date, 1, null), CancellationToken.None);

        Assert.True(again.IsFailure);
        Assert.Equal(RegisterPaymentHandler.AlreadySettledMessage, again.Errors[0].Message);
        Assert.Single(bill.Payments);
    }

    [Fact]
    public async Task Register_payment_allows_partial_then_the_remainder_with_interest_but_nothing_after()
    {
        var bill = _store.AddMonthlyBill(_store.AddUserBill(User, "Internet", 200m), Dec, 200m);
        var handler = new RegisterPaymentHandler(_bills, new FakeCatalogReadPort(), new RegisterPaymentRequestValidator());
        var date = new DateOnly(2027, 1, 5);

        Assert.True((await handler.Handle(User, bill.Id, new RegisterPaymentRequest(150m, date, 1, null), CancellationToken.None)).IsSuccess);
        Assert.True((await handler.Handle(User, bill.Id, new RegisterPaymentRequest(60m, date, 1, null), CancellationToken.None)).IsSuccess);
        var extra = await handler.Handle(User, bill.Id, new RegisterPaymentRequest(10m, date, 1, null), CancellationToken.None);

        Assert.True(extra.IsFailure);
        Assert.Equal(2, bill.Payments.Count);
    }

    [Fact]
    public async Task Register_payment_allows_repeated_contributions_on_investment_bills()
    {
        var userBill = _store.AddUserBill(User, "Reserva", 500m);
        userBill.BillCategoryId = FakeCatalogReadPort.InvestmentCategory;
        var bill = _store.AddMonthlyBill(userBill, Dec, 500m);
        var handler = new RegisterPaymentHandler(_bills, new FakeCatalogReadPort(), new RegisterPaymentRequestValidator());
        var date = new DateOnly(2027, 1, 5);

        Assert.True((await handler.Handle(User, bill.Id, new RegisterPaymentRequest(500m, date, 1, null), CancellationToken.None)).IsSuccess);
        Assert.True((await handler.Handle(User, bill.Id, new RegisterPaymentRequest(200m, date, 1, null), CancellationToken.None)).IsSuccess);
        Assert.Equal(2, bill.Payments.Count);
    }

    [Fact]
    public async Task Register_payment_in_previous_month_is_allowed()
    {
        var userBill = _store.AddUserBill(User, "Internet", 100m);
        var old = _store.AddMonthlyBill(userBill, Dec, 100m);
        _store.AddMonthlyBill(userBill, Jan, 100m);
        var handler = new RegisterPaymentHandler(_bills, new FakeCatalogReadPort(), new RegisterPaymentRequestValidator());

        var result = await handler.Handle(User, old.Id, new RegisterPaymentRequest(40m, Dec, 1, null), CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Single(old.Payments);
    }

    [Fact]
    public async Task Register_payment_rejects_invalid_amount()
    {
        var bill = _store.AddMonthlyBill(_store.AddUserBill(User, "Internet", 100m), Dec, 100m);
        var handler = new RegisterPaymentHandler(_bills, new FakeCatalogReadPort(), new RegisterPaymentRequestValidator());

        var result = await handler.Handle(User, bill.Id, new RegisterPaymentRequest(0m, Dec, 1, null), CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Single(result.Errors);
    }

    [Fact]
    public async Task Register_payment_rejects_inactive_or_unknown_method()
    {
        var bill = _store.AddMonthlyBill(_store.AddUserBill(User, "Internet", 100m), Dec, 100m);
        var handler = new RegisterPaymentHandler(_bills, new FakeCatalogReadPort(), new RegisterPaymentRequestValidator());

        var inactive = await handler.Handle(User, bill.Id, new RegisterPaymentRequest(10m, Dec, FakeCatalogReadPort.InactiveMethod, null), CancellationToken.None);
        var unknown = await handler.Handle(User, bill.Id, new RegisterPaymentRequest(10m, Dec, 777, null), CancellationToken.None);

        Assert.Equal(MonthlyFinance.Features.Catalog.CatalogMessages.InvalidPaymentMethod, inactive.Errors[0].Message);
        Assert.True(unknown.IsFailure);
        Assert.Empty(bill.Payments);
    }

    [Fact]
    public async Task Another_users_bill_is_not_found()
    {
        var bill = _store.AddMonthlyBill(_store.AddUserBill(User, "Internet", 100m), Dec, 100m);
        var handler = new RegisterPaymentHandler(_bills, new FakeCatalogReadPort(), new RegisterPaymentRequestValidator());

        var result = await handler.Handle(Other, bill.Id, new RegisterPaymentRequest(10m, Dec, 1, null), CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Empty(bill.Payments);
    }

    [Fact]
    public async Task Remove_monthly_bill_with_payments_is_blocked()
    {
        var bill = _store.AddMonthlyBill(_store.AddUserBill(User, "Internet", 100m), Dec, 100m);
        bill.Payments.Add(new Payment { Id = Guid.NewGuid(), MonthlyBillId = bill.Id, Amount = 10m });
        var handler = new RemoveMonthlyBillHandler(_bills, _guard);

        var result = await handler.Handle(User, bill.Id, CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Equal(RemoveMonthlyBillHandler.HasPaymentsMessage, result.Errors[0].Message);
        Assert.Single(_store.MonthlyBills);
    }

    [Fact]
    public async Task Remove_monthly_bill_without_payments_removes_it()
    {
        var bill = _store.AddMonthlyBill(_store.AddUserBill(User, "Internet", 100m), Dec, 100m);
        var handler = new RemoveMonthlyBillHandler(_bills, _guard);

        var result = await handler.Handle(User, bill.Id, CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Empty(_store.MonthlyBills);
    }

    [Fact]
    public async Task Create_income_requires_an_open_latest_month()
    {
        var handler = new CreateIncomeHandler(_incomes, _guard, new IncomeRequestValidator());

        var withoutMonth = await handler.Handle(User, Dec, new IncomeRequest("Salário", 5000m), CancellationToken.None);
        _store.AddMonthlyBill(_store.AddUserBill(User, "Internet", 100m), Dec, 100m);
        var inLatest = await handler.Handle(User, Dec, new IncomeRequest("Salário", 5000m), CancellationToken.None);

        Assert.True(withoutMonth.IsFailure);
        Assert.True(inLatest.IsSuccess);
        Assert.Single(_store.Incomes);
    }

    [Fact]
    public async Task Add_monthly_bill_blocks_duplicates_and_inactive_bills()
    {
        var active = _store.AddUserBill(User, "Internet", 100m);
        var inactive = _store.AddUserBill(User, "Escola", 800m, active: false);
        _store.AddMonthlyBill(active, Dec, 100m);
        var handler = new AddMonthlyBillHandler(_bills, _userBills, _guard, new AddMonthlyBillRequestValidator());

        var duplicate = await handler.Handle(User, Dec, new AddMonthlyBillRequest(active.Id, 100m), CancellationToken.None);
        var notActive = await handler.Handle(User, Dec, new AddMonthlyBillRequest(inactive.Id, 800m), CancellationToken.None);

        Assert.Equal(AddMonthlyBillHandler.DuplicateMessage, duplicate.Errors[0].Message);
        Assert.Equal(AddMonthlyBillHandler.InactiveMessage, notActive.Errors[0].Message);
    }
}
