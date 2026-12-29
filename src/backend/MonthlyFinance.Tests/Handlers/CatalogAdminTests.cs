using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Enums;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Users;
using MonthlyFinance.Tests.Support;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace MonthlyFinance.Tests.Handlers;

public class CatalogAdminTests
{
    private readonly FakeCatalogAdminRepository _catalog = new();

    [Fact]
    public async Task Create_category_uses_next_id_and_starts_active()
    {
        var handler = new CreateBillCategoryHandler(_catalog, new BillCategoryRequestValidator());

        var result = await handler.Handle(new BillCategoryRequest("Lazer", 11), CancellationToken.None);

        Assert.True(result.IsSuccess);
        var created = Assert.Single(_catalog.Categories, c => c.Name == "Lazer");
        Assert.Equal(100, created.Id);
        Assert.True(created.IsActive);
    }

    [Fact]
    public async Task Duplicate_names_are_blocked_on_create_and_update()
    {
        var create = new CreateBillCategoryHandler(_catalog, new BillCategoryRequestValidator());
        var update = new UpdateBillCategoryHandler(_catalog, new BillCategoryRequestValidator());

        var created = await create.Handle(new BillCategoryRequest("Moradia", 1), CancellationToken.None);
        var updated = await update.Handle(99, new BillCategoryRequest("Moradia", 1), CancellationToken.None);

        Assert.Equal(CatalogMessages.DuplicateName, created.Errors[0].Message);
        Assert.Equal(CatalogMessages.DuplicateName, updated.Errors[0].Message);
    }

    [Fact]
    public async Task Update_keeps_the_same_name_for_the_same_record()
    {
        var update = new UpdateBillCategoryHandler(_catalog, new BillCategoryRequestValidator());

        var result = await update.Handle(1, new BillCategoryRequest("Moradia", 5), CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal(5, _catalog.Categories[0].SortOrder);
    }

    [Fact]
    public async Task Deactivate_and_reactivate_never_delete()
    {
        var handler = new SetBillTemplateActiveHandler(_catalog);

        await handler.Handle(1, new SetActiveRequest(false), CancellationToken.None);
        Assert.False(_catalog.Templates[0].IsActive);

        await handler.Handle(1, new SetActiveRequest(true), CancellationToken.None);
        Assert.True(_catalog.Templates[0].IsActive);
        Assert.Single(_catalog.Templates);
    }

    [Fact]
    public async Task Template_requires_an_active_category()
    {
        var handler = new CreateBillTemplateHandler(_catalog, new BillTemplateRequestValidator());

        var inactive = await handler.Handle(new BillTemplateRequest("Seguro", 99, 10m), CancellationToken.None);
        var missing = await handler.Handle(new BillTemplateRequest("Seguro", 12345, 10m), CancellationToken.None);
        var ok = await handler.Handle(new BillTemplateRequest("Seguro", 1, 10m), CancellationToken.None);

        Assert.Equal(CatalogMessages.InvalidCategory, inactive.Errors[0].Message);
        Assert.True(missing.IsFailure);
        Assert.True(ok.IsSuccess);
        Assert.Equal(2, _catalog.Templates.Count);
    }

    [Fact]
    public async Task Create_payment_method_validates_and_assigns_id()
    {
        var handler = new CreatePaymentMethodHandler(_catalog, new PaymentMethodRequestValidator());

        var empty = await handler.Handle(new PaymentMethodRequest(" "), CancellationToken.None);
        var ok = await handler.Handle(new PaymentMethodRequest("Vale"), CancellationToken.None);

        Assert.True(empty.IsFailure);
        Assert.True(ok.IsSuccess);
        Assert.Equal(2, _catalog.PaymentMethods.Max(m => m.Id));
    }

    [Fact]
    public async Task Unknown_record_is_not_found()
    {
        var handler = new SetPaymentMethodActiveHandler(_catalog);

        var result = await handler.Handle(555, new SetActiveRequest(false), CancellationToken.None);

        Assert.True(result.IsFailure);
    }
}

public class CardAndOperationTypeAdminTests
{
    private readonly FakeCatalogAdminRepository _catalog = new();

    [Fact]
    public async Task Create_card_assigns_next_id_and_blocks_duplicates()
    {
        var handler = new CreateCardHandler(_catalog, new CardRequestValidator());

        var created = await handler.Handle(new CardRequest("Cartão principal"), CancellationToken.None);
        var duplicate = await handler.Handle(new CardRequest("Outros"), CancellationToken.None);

        Assert.True(created.IsSuccess);
        Assert.Equal(2, _catalog.Cards.Max(c => c.Id));
        Assert.Equal(CatalogMessages.DuplicateName, duplicate.Errors[0].Message);
    }

    [Fact]
    public async Task Card_and_operation_type_can_be_renamed_and_deactivated_never_deleted()
    {
        var rename = new UpdateOperationTypeHandler(_catalog, new OperationTypeRequestValidator());
        var deactivate = new SetCardActiveHandler(_catalog);

        var renamed = await rename.Handle(1, new OperationTypeRequest("Pagamento à vista"), CancellationToken.None);
        await deactivate.Handle(1, new SetActiveRequest(false), CancellationToken.None);

        Assert.True(renamed.IsSuccess);
        Assert.Equal("Pagamento à vista", _catalog.OperationTypes[0].Name);
        Assert.False(_catalog.Cards[0].IsActive);
        Assert.Single(_catalog.Cards);
    }

    [Fact]
    public async Task Empty_names_are_rejected()
    {
        var card = await new CreateCardHandler(_catalog, new CardRequestValidator()).Handle(new CardRequest(" "), CancellationToken.None);
        var type = await new CreateOperationTypeHandler(_catalog, new OperationTypeRequestValidator()).Handle(new OperationTypeRequest(""), CancellationToken.None);

        Assert.True(card.IsFailure);
        Assert.True(type.IsFailure);
    }
}

public class AdminInitialImporterTests
{
    private static AdminInitialImporter Importer(FakeUserRepository users, string email)
    {
        return new AdminInitialImporter(users, Options.Create(new BootstrapOptions { AdminEmail = email }), NullLogger<AdminInitialImporter>.Instance);
    }

    [Fact]
    public async Task Creates_the_first_administrator_with_user_and_administrator_roles()
    {
        var users = new FakeUserRepository();

        var created = await Importer(users, "admin@example.com").ExecuteAsync(CancellationToken.None);

        Assert.True(created);
        var user = Assert.Single(users.Users);
        Assert.True(user.Active);
        Assert.Contains(user.Roles, r => r.Role == UserRoleType.Administrator);
        Assert.Contains(user.Roles, r => r.Role == UserRoleType.User);
    }

    [Fact]
    public async Task Promotes_an_existing_user_without_duplicating_it()
    {
        var users = new FakeUserRepository();
        users.Users.Add(new User { Id = Guid.NewGuid(), Email = "admin@example.com", Name = "Admin", Active = false, Roles = new() });

        await Importer(users, "admin@example.com").ExecuteAsync(CancellationToken.None);

        var user = Assert.Single(users.Users);
        Assert.True(user.Active);
        Assert.Equal(2, user.Roles.Count);
    }

    [Fact]
    public async Task Does_nothing_when_an_administrator_already_exists_or_email_is_invalid()
    {
        var users = new FakeUserRepository();
        users.Users.Add(new User { Id = Guid.NewGuid(), Email = "a@example.com", Name = "A", Active = true, Roles = new() { new UserRole { Role = UserRoleType.Administrator } } });

        var existing = await Importer(users, "other@example.com").ExecuteAsync(CancellationToken.None);
        var invalid = await Importer(new FakeUserRepository(), "sem-arroba").ExecuteAsync(CancellationToken.None);
        var empty = await Importer(new FakeUserRepository(), "").ExecuteAsync(CancellationToken.None);

        Assert.False(existing);
        Assert.False(invalid);
        Assert.False(empty);
        Assert.Single(users.Users);
    }
}
