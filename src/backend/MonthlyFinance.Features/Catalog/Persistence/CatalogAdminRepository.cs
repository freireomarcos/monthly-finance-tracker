using MonthlyFinance.Features.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MonthlyFinance.Features.Catalog;

public class CatalogAdminRepository : ICatalogAdminRepository
{
    private readonly MonthlyFinanceDbContext _db;

    public CatalogAdminRepository(MonthlyFinanceDbContext db)
    {
        _db = db;
    }

    public async Task<BillCategory?> GetCategoryAsync(int id, CancellationToken ct)
    {
        return await _db.BillCategories.FirstOrDefaultAsync(c => c.Id == id, ct);
    }

    public async Task<PaymentMethod?> GetPaymentMethodAsync(int id, CancellationToken ct)
    {
        return await _db.PaymentMethods.FirstOrDefaultAsync(m => m.Id == id, ct);
    }

    public async Task<Card?> GetCardAsync(int id, CancellationToken ct)
    {
        return await _db.Cards.FirstOrDefaultAsync(c => c.Id == id, ct);
    }

    public async Task<OperationType?> GetOperationTypeAsync(int id, CancellationToken ct)
    {
        return await _db.OperationTypes.FirstOrDefaultAsync(t => t.Id == id, ct);
    }

    public async Task<BillTemplate?> GetTemplateAsync(int id, CancellationToken ct)
    {
        return await _db.BillTemplates.FirstOrDefaultAsync(t => t.Id == id, ct);
    }

    public async Task<bool> CategoryNameExistsAsync(string name, int? exceptId, CancellationToken ct)
    {
        return await _db.BillCategories.AnyAsync(c => c.Name == name && c.Id != exceptId, ct);
    }

    public async Task<bool> PaymentMethodNameExistsAsync(string name, int? exceptId, CancellationToken ct)
    {
        return await _db.PaymentMethods.AnyAsync(m => m.Name == name && m.Id != exceptId, ct);
    }

    public async Task<bool> CardNameExistsAsync(string name, int? exceptId, CancellationToken ct)
    {
        return await _db.Cards.AnyAsync(c => c.Name == name && c.Id != exceptId, ct);
    }

    public async Task<bool> OperationTypeNameExistsAsync(string name, int? exceptId, CancellationToken ct)
    {
        return await _db.OperationTypes.AnyAsync(t => t.Name == name && t.Id != exceptId, ct);
    }

    public async Task<bool> TemplateNameExistsAsync(string name, int? exceptId, CancellationToken ct)
    {
        return await _db.BillTemplates.AnyAsync(t => t.Name == name && t.Id != exceptId, ct);
    }

    public async Task<int> NextCategoryIdAsync(CancellationToken ct)
    {
        return await _db.BillCategories.MaxAsync(c => (int?)c.Id, ct) + 1 ?? 1;
    }

    public async Task<int> NextPaymentMethodIdAsync(CancellationToken ct)
    {
        return await _db.PaymentMethods.MaxAsync(m => (int?)m.Id, ct) + 1 ?? 1;
    }

    public async Task<int> NextCardIdAsync(CancellationToken ct)
    {
        return await _db.Cards.MaxAsync(c => (int?)c.Id, ct) + 1 ?? 1;
    }

    public async Task<int> NextOperationTypeIdAsync(CancellationToken ct)
    {
        return await _db.OperationTypes.MaxAsync(t => (int?)t.Id, ct) + 1 ?? 1;
    }

    public async Task<int> NextTemplateIdAsync(CancellationToken ct)
    {
        return await _db.BillTemplates.MaxAsync(t => (int?)t.Id, ct) + 1 ?? 1;
    }

    public void Add(BillCategory category)
    {
        _db.BillCategories.Add(category);
    }

    public void Add(PaymentMethod method)
    {
        _db.PaymentMethods.Add(method);
    }

    public void Add(Card card)
    {
        _db.Cards.Add(card);
    }

    public void Add(OperationType operationType)
    {
        _db.OperationTypes.Add(operationType);
    }

    public void Add(BillTemplate template)
    {
        _db.BillTemplates.Add(template);
    }

    public async Task SaveAsync(CancellationToken ct)
    {
        await _db.SaveChangesAsync(ct);
    }
}
