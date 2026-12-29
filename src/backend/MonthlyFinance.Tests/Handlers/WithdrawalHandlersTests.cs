using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Rules;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.MonthlyBills;
using MonthlyFinance.Tests.Support;

namespace MonthlyFinance.Tests.Handlers;

public class WithdrawalHandlersTests
{
    private static readonly Guid User = Guid.NewGuid();
    private static readonly Guid Other = Guid.NewGuid();
    private static readonly DateOnly Dec = new(2026, 12, 1);
    private static readonly DateOnly Jan = new(2027, 1, 1);

    private readonly FakeStore _store = new();
    private readonly FakeMonthlyBillRepository _bills;
    private readonly MonthGuard _guard;

    public WithdrawalHandlersTests()
    {
        _bills = new FakeMonthlyBillRepository(_store);
        _guard = new MonthGuard(_bills);
    }

    private RegisterWithdrawalHandler Register()
    {
        return new RegisterWithdrawalHandler(_bills, _guard, new FakeCatalogReadPort(), new RegisterWithdrawalRequestValidator());
    }

    private MonthlyBill InvestmentBill(DateOnly competence, decimal contributed)
    {
        var userBill = _store.AddUserBill(User, "Reserva", 500m);
        userBill.BillCategoryId = FakeCatalogReadPort.InvestmentCategory;
        var bill = _store.AddMonthlyBill(userBill, competence, 500m);
        if (contributed > 0)
        {
            bill.Payments.Add(new Payment { Id = Guid.NewGuid(), MonthlyBillId = bill.Id, Amount = contributed, PaidAt = competence, PaymentMethodId = 1 });
        }

        return bill;
    }

    [Fact]
    public async Task Register_withdrawal_in_latest_month_succeeds()
    {
        var bill = InvestmentBill(Dec, 500m);

        var result = await Register().Handle(User, bill.Id, new RegisterWithdrawalRequest(200m, Dec, "emergência"), CancellationToken.None);

        Assert.True(result.IsSuccess);
        var withdrawal = Assert.Single(bill.Withdrawals);
        Assert.Equal(200m, withdrawal.Amount);
        Assert.Equal("emergência", withdrawal.Notes);
        Assert.Equal(300m, await _bills.TotalInvestedAsync(User, bill.UserBillId, CancellationToken.None));
    }

    [Fact]
    public async Task Register_withdrawal_rejects_non_investment_bill()
    {
        var bill = _store.AddMonthlyBill(_store.AddUserBill(User, "Internet", 100m), Dec, 100m);
        bill.Payments.Add(new Payment { Id = Guid.NewGuid(), MonthlyBillId = bill.Id, Amount = 100m, PaidAt = Dec, PaymentMethodId = 1 });

        var result = await Register().Handle(User, bill.Id, new RegisterWithdrawalRequest(10m, Dec, null), CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Equal(RegisterWithdrawalHandler.NotInvestmentMessage, result.Errors[0].Message);
        Assert.Empty(bill.Withdrawals);
    }

    [Fact]
    public async Task Register_withdrawal_rejects_amount_above_total_invested()
    {
        var bill = InvestmentBill(Dec, 300m);

        var first = await Register().Handle(User, bill.Id, new RegisterWithdrawalRequest(200m, Dec, null), CancellationToken.None);
        var second = await Register().Handle(User, bill.Id, new RegisterWithdrawalRequest(150m, Dec, null), CancellationToken.None);

        Assert.True(first.IsSuccess);
        Assert.True(second.IsFailure);
        Assert.Equal(RegisterWithdrawalHandler.ExceedsInvestedMessage, second.Errors[0].Message);
        Assert.Single(bill.Withdrawals);
    }

    [Fact]
    public async Task Register_withdrawal_counts_contributions_from_all_months()
    {
        var userBill = _store.AddUserBill(User, "Reserva", 500m);
        userBill.BillCategoryId = FakeCatalogReadPort.InvestmentCategory;
        var old = _store.AddMonthlyBill(userBill, Dec, 500m);
        old.Payments.Add(new Payment { Id = Guid.NewGuid(), MonthlyBillId = old.Id, Amount = 500m, PaidAt = Dec, PaymentMethodId = 1 });
        var current = _store.AddMonthlyBill(userBill, Jan, 500m);

        var result = await Register().Handle(User, current.Id, new RegisterWithdrawalRequest(400m, Jan, null), CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Single(current.Withdrawals);
    }

    [Fact]
    public async Task Register_withdrawal_in_previous_month_is_blocked()
    {
        var old = InvestmentBill(Dec, 500m);
        _store.AddMonthlyBill(_store.UserBills.First(u => u.Id == old.UserBillId), Jan, 500m);

        var result = await Register().Handle(User, old.Id, new RegisterWithdrawalRequest(100m, Jan, null), CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Equal(CompetenceRules.NotEditableMessage, result.Errors[0].Message);
        Assert.Empty(old.Withdrawals);
    }

    [Fact]
    public async Task Register_withdrawal_rejects_invalid_amount()
    {
        var bill = InvestmentBill(Dec, 500m);

        var result = await Register().Handle(User, bill.Id, new RegisterWithdrawalRequest(0m, Dec, null), CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Empty(bill.Withdrawals);
    }

    [Fact]
    public async Task Register_withdrawal_for_another_users_bill_is_not_found()
    {
        var bill = InvestmentBill(Dec, 500m);

        var result = await Register().Handle(Other, bill.Id, new RegisterWithdrawalRequest(10m, Dec, null), CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Equal(CommonMessages.NotFound, result.Errors[0].Message);
    }

    [Fact]
    public async Task Remove_withdrawal_in_latest_month_succeeds_and_other_user_cannot()
    {
        var bill = InvestmentBill(Dec, 500m);
        await Register().Handle(User, bill.Id, new RegisterWithdrawalRequest(100m, Dec, null), CancellationToken.None);
        var id = bill.Withdrawals[0].Id;
        var handler = new RemoveWithdrawalHandler(_bills, _guard);

        var foreign = await handler.Handle(Other, id, CancellationToken.None);
        var own = await handler.Handle(User, id, CancellationToken.None);

        Assert.True(foreign.IsFailure);
        Assert.True(own.IsSuccess);
        Assert.Empty(bill.Withdrawals);
    }

    [Fact]
    public async Task Remove_monthly_bill_with_withdrawals_is_blocked()
    {
        var bill = InvestmentBill(Dec, 0m);
        bill.Withdrawals.Add(new Withdrawal { Id = Guid.NewGuid(), MonthlyBillId = bill.Id, Amount = 10m, Date = Dec });

        var result = await new RemoveMonthlyBillHandler(_bills, _guard).Handle(User, bill.Id, CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Equal(RemoveMonthlyBillHandler.HasPaymentsMessage, result.Errors[0].Message);
        Assert.Contains(_store.MonthlyBills, b => b.Id == bill.Id);
    }
}
