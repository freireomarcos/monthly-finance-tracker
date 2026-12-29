using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Users;
using MonthlyFinance.Contracts.Enums;

namespace MonthlyFinance.Tests.Support;

public sealed class FakeCatalogReadPort : ICatalogReadPort
{
    public const int ActiveCategory = 1;
    public const int OtherActiveCategory = 8;
    public const int InactiveCategory = 99;
    public const int InvestmentCategory = 12;
    public const int ActiveMethod = 1;
    public const int InactiveMethod = 2;
    public const int ActiveTemplate = 5;
    public const int InactiveTemplate = 7;

    public Task<CatalogDto> GetAsync(CancellationToken ct)
    {
        var catalog = new CatalogDto(
            new[]
            {
                new BillCategoryDto(ActiveCategory, "Moradia", 1, true),
                new BillCategoryDto(OtherActiveCategory, "Educação", 8, true),
                new BillCategoryDto(InactiveCategory, "Antiga", 99, false),
                new BillCategoryDto(InvestmentCategory, "Investimentos", 12, true, true)
            },
            new[]
            {
                new PaymentMethodDto(ActiveMethod, "PIX", true),
                new PaymentMethodDto(InactiveMethod, "Boleto", false)
            },
            new[]
            {
                new BillTemplateDto(ActiveTemplate, "Internet", ActiveCategory, 0m, true),
                new BillTemplateDto(6, "Celular", ActiveCategory, 0m, true),
                new BillTemplateDto(InactiveTemplate, "Fax", ActiveCategory, 0m, false)
            },
            new[] { new CardDto(1, "Outros", true) },
            new[] { new OperationTypeDto(1, "Pagamento direto", true) });
        return Task.FromResult(catalog);
    }
}

public sealed class FakeCatalogAdminRepository : ICatalogAdminRepository
{
    public List<BillCategory> Categories { get; } = new() { new BillCategory { Id = 1, Name = "Moradia", SortOrder = 1, IsActive = true }, new BillCategory { Id = 99, Name = "Antiga", SortOrder = 99, IsActive = false } };
    public List<PaymentMethod> PaymentMethods { get; } = new() { new PaymentMethod { Id = 1, Name = "PIX", IsActive = true } };
    public List<Card> Cards { get; } = new() { new Card { Id = 1, Name = "Outros", IsActive = true } };
    public List<OperationType> OperationTypes { get; } = new() { new OperationType { Id = 1, Name = "Pagamento direto", IsActive = true } };
    public List<BillTemplate> Templates { get; } = new() { new BillTemplate { Id = 1, Name = "Aluguel", BillCategoryId = 1, DefaultAmount = 0m, IsActive = true } };

    public Task<BillCategory?> GetCategoryAsync(int id, CancellationToken ct)
    {
        return Task.FromResult(Categories.FirstOrDefault(c => c.Id == id));
    }

    public Task<PaymentMethod?> GetPaymentMethodAsync(int id, CancellationToken ct)
    {
        return Task.FromResult(PaymentMethods.FirstOrDefault(m => m.Id == id));
    }

    public Task<Card?> GetCardAsync(int id, CancellationToken ct)
    {
        return Task.FromResult(Cards.FirstOrDefault(c => c.Id == id));
    }

    public Task<OperationType?> GetOperationTypeAsync(int id, CancellationToken ct)
    {
        return Task.FromResult(OperationTypes.FirstOrDefault(t => t.Id == id));
    }

    public Task<bool> CardNameExistsAsync(string name, int? exceptId, CancellationToken ct)
    {
        return Task.FromResult(Cards.Any(c => c.Name == name && c.Id != exceptId));
    }

    public Task<bool> OperationTypeNameExistsAsync(string name, int? exceptId, CancellationToken ct)
    {
        return Task.FromResult(OperationTypes.Any(t => t.Name == name && t.Id != exceptId));
    }

    public Task<int> NextCardIdAsync(CancellationToken ct)
    {
        return Task.FromResult(Cards.Max(c => c.Id) + 1);
    }

    public Task<int> NextOperationTypeIdAsync(CancellationToken ct)
    {
        return Task.FromResult(OperationTypes.Max(t => t.Id) + 1);
    }

    public void Add(Card card)
    {
        Cards.Add(card);
    }

    public void Add(OperationType operationType)
    {
        OperationTypes.Add(operationType);
    }

    public Task<BillTemplate?> GetTemplateAsync(int id, CancellationToken ct)
    {
        return Task.FromResult(Templates.FirstOrDefault(t => t.Id == id));
    }

    public Task<bool> CategoryNameExistsAsync(string name, int? exceptId, CancellationToken ct)
    {
        return Task.FromResult(Categories.Any(c => c.Name == name && c.Id != exceptId));
    }

    public Task<bool> PaymentMethodNameExistsAsync(string name, int? exceptId, CancellationToken ct)
    {
        return Task.FromResult(PaymentMethods.Any(m => m.Name == name && m.Id != exceptId));
    }

    public Task<bool> TemplateNameExistsAsync(string name, int? exceptId, CancellationToken ct)
    {
        return Task.FromResult(Templates.Any(t => t.Name == name && t.Id != exceptId));
    }

    public Task<int> NextCategoryIdAsync(CancellationToken ct)
    {
        return Task.FromResult(Categories.Max(c => c.Id) + 1);
    }

    public Task<int> NextPaymentMethodIdAsync(CancellationToken ct)
    {
        return Task.FromResult(PaymentMethods.Max(m => m.Id) + 1);
    }

    public Task<int> NextTemplateIdAsync(CancellationToken ct)
    {
        return Task.FromResult(Templates.Max(t => t.Id) + 1);
    }

    public void Add(BillCategory category)
    {
        Categories.Add(category);
    }

    public void Add(PaymentMethod method)
    {
        PaymentMethods.Add(method);
    }

    public void Add(BillTemplate template)
    {
        Templates.Add(template);
    }

    public Task SaveAsync(CancellationToken ct)
    {
        return Task.CompletedTask;
    }
}

public sealed class FakeUserRepository : IUserRepository
{
    public List<User> Users { get; } = new();

    public Task<User?> GetByIdAsync(Guid id, CancellationToken ct)
    {
        return Task.FromResult(Users.FirstOrDefault(u => u.Id == id));
    }

    public Task<User?> GetByEmailAsync(string email, CancellationToken ct)
    {
        return Task.FromResult(Users.FirstOrDefault(u => u.Email == email));
    }

    public Task<bool> AnyWithRoleAsync(UserRoleType role, CancellationToken ct)
    {
        return Task.FromResult(Users.Any(u => u.Roles.Any(r => r.Role == role)));
    }

    public Task AddAsync(User user, CancellationToken ct)
    {
        Users.Add(user);
        return Task.CompletedTask;
    }

    public Task SaveAsync(CancellationToken ct)
    {
        return Task.CompletedTask;
    }
}
