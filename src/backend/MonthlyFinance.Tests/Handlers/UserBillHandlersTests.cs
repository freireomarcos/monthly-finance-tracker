using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.MonthlyBills;
using MonthlyFinance.Features.UserBills;
using MonthlyFinance.Tests.Support;
using Moq;

namespace MonthlyFinance.Tests.Handlers;

public class UserBillHandlersTests
{
    private static readonly Guid User = Guid.NewGuid();
    private static readonly DateOnly Dec = new(2026, 12, 1);

    private readonly FakeStore _store = new();

    private static CatalogDto Catalog()
    {
        return new CatalogDto(
            new[] { new BillCategoryDto(2, "Contas de consumo", 2, true) },
            new[] { new PaymentMethodDto(1, "PIX", true) },
            new[] { new BillTemplateDto(5, "Internet", 2, 0m, true), new BillTemplateDto(6, "Celular", 2, 0m, true), new BillTemplateDto(7, "Fax", 2, 0m, false) },
            new[] { new CardDto(1, "Outros", true) },
            new[] { new OperationTypeDto(1, "Pagamento direto", true) });
    }

    private AddUserBillsFromTemplatesHandler FromTemplates()
    {
        var catalog = new Mock<ICatalogReadPort>(MockBehavior.Strict);
        catalog.Setup(c => c.GetAsync(It.IsAny<CancellationToken>())).ReturnsAsync(Catalog());
        return new AddUserBillsFromTemplatesHandler(new FakeUserBillRepository(_store), new FakeMonthlyBillRepository(_store), catalog.Object);
    }

    [Fact]
    public async Task Templates_are_copied_into_user_bills()
    {
        var result = await FromTemplates().Handle(User, new AddFromTemplatesRequest(new[] { 5, 6 }, false), CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal(2, _store.UserBills.Count);
        Assert.All(_store.UserBills, b => Assert.Equal(User, b.UserId));
        Assert.Contains(_store.UserBills, b => b.Name == "Internet" && b.BillTemplateId == 5 && b.BillCategoryId == 2);
    }

    [Fact]
    public async Task Linking_the_same_template_twice_is_blocked()
    {
        _store.AddUserBill(User, "Internet", 0m, templateId: 5);

        var result = await FromTemplates().Handle(User, new AddFromTemplatesRequest(new[] { 5 }, false), CancellationToken.None);

        Assert.Equal(AddUserBillsFromTemplatesHandler.AlreadyLinkedMessage, result.Errors[0].Message);
        Assert.Single(_store.UserBills);
    }

    [Fact]
    public async Task Another_user_can_link_the_same_template()
    {
        _store.AddUserBill(Guid.NewGuid(), "Internet", 0m, templateId: 5);

        var result = await FromTemplates().Handle(User, new AddFromTemplatesRequest(new[] { 5 }, false), CancellationToken.None);

        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task Unknown_template_or_empty_selection_fails()
    {
        var unknown = await FromTemplates().Handle(User, new AddFromTemplatesRequest(new[] { 99 }, false), CancellationToken.None);
        var empty = await FromTemplates().Handle(User, new AddFromTemplatesRequest(Array.Empty<int>(), false), CancellationToken.None);

        Assert.True(unknown.IsFailure);
        Assert.Equal(AddUserBillsFromTemplatesHandler.EmptySelectionMessage, empty.Errors[0].Message);
    }

    [Fact]
    public async Task Create_user_bill_can_join_the_current_month()
    {
        var existing = _store.AddUserBill(User, "Internet", 100m);
        _store.AddMonthlyBill(existing, Dec, 100m);
        var handler = new CreateUserBillHandler(new FakeUserBillRepository(_store), new FakeMonthlyBillRepository(_store), new FakeCatalogReadPort(), new UserBillRequestValidator());

        var result = await handler.Handle(User, new UserBillRequest("Academia", 8, 120m, true), CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Contains(_store.MonthlyBills, b => b.UserBillId == result.Value.Id && b.Competence == Dec && b.PlannedAmount == 120m);
    }

    [Fact]
    public async Task Create_user_bill_validates_name_and_category()
    {
        var handler = new CreateUserBillHandler(new FakeUserBillRepository(_store), new FakeMonthlyBillRepository(_store), new FakeCatalogReadPort(), new UserBillRequestValidator());

        var result = await handler.Handle(User, new UserBillRequest(" ", 99, -1m, false), CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Empty(_store.UserBills);
    }

    [Fact]
    public async Task Create_user_bill_rejects_inactive_category()
    {
        var handler = new CreateUserBillHandler(new FakeUserBillRepository(_store), new FakeMonthlyBillRepository(_store), new FakeCatalogReadPort(), new UserBillRequestValidator());

        var result = await handler.Handle(User, new UserBillRequest("Academia", FakeCatalogReadPort.InactiveCategory, 10m, false), CancellationToken.None);

        Assert.Equal(MonthlyFinance.Features.Catalog.CatalogMessages.InvalidCategory, result.Errors[0].Message);
        Assert.Empty(_store.UserBills);
    }

    [Fact]
    public async Task Inactive_template_cannot_be_added()
    {
        var result = await FromTemplates().Handle(User, new AddFromTemplatesRequest(new[] { 7 }, false), CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Empty(_store.UserBills);
    }

    [Fact]
    public async Task Renaming_a_user_bill_does_not_touch_the_template()
    {
        var bill = _store.AddUserBill(User, "Internet", 100m, templateId: 5);
        var handler = new UpdateUserBillHandler(new FakeUserBillRepository(_store), new FakeCatalogReadPort(), new UserBillRequestValidator());

        var result = await handler.Handle(User, bill.Id, new UserBillRequest("Internet casa", FakeCatalogReadPort.ActiveCategory, 120m, false), CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal("Internet casa", bill.Name);
        Assert.Equal(5, bill.BillTemplateId);
    }

    [Fact]
    public async Task Updating_a_user_bill_stores_trimmed_notes_and_blank_clears_them()
    {
        var bill = _store.AddUserBill(User, "Internet", 100m);
        var handler = new UpdateUserBillHandler(new FakeUserBillRepository(_store), new FakeCatalogReadPort(), new UserBillRequestValidator());

        await handler.Handle(User, bill.Id, new UserBillRequest("Internet", FakeCatalogReadPort.ActiveCategory, 100m, false, "  vence dia 10  "), CancellationToken.None);
        Assert.Equal("vence dia 10", bill.Notes);

        await handler.Handle(User, bill.Id, new UserBillRequest("Internet", FakeCatalogReadPort.ActiveCategory, 100m, false, " "), CancellationToken.None);
        Assert.Null(bill.Notes);
    }

    [Fact]
    public async Task Due_day_must_be_between_1_and_31()
    {
        var handler = new CreateUserBillHandler(new FakeUserBillRepository(_store), new FakeMonthlyBillRepository(_store), new FakeCatalogReadPort(), new UserBillRequestValidator());

        var invalid = await handler.Handle(User, new UserBillRequest("Aluguel", FakeCatalogReadPort.ActiveCategory, 10m, false, null, 32), CancellationToken.None);
        var valid = await handler.Handle(User, new UserBillRequest("Aluguel", FakeCatalogReadPort.ActiveCategory, 10m, false, null, 10), CancellationToken.None);

        Assert.True(invalid.IsFailure);
        Assert.True(valid.IsSuccess);
        Assert.Equal(10, valid.Value!.DueDay);
    }

    [Fact]
    public async Task Deactivating_another_users_bill_is_not_found()
    {
        var bill = _store.AddUserBill(Guid.NewGuid(), "Internet", 100m);
        var handler = new SetUserBillActiveHandler(new FakeUserBillRepository(_store));

        var result = await handler.Handle(User, bill.Id, new SetActiveRequest(false), CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.True(bill.IsActive);
    }
}
