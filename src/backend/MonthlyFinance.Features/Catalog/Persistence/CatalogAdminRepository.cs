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

    public async Task<T?> GetAsync<T>(int id, CancellationToken ct) where T : class, ICatalogItem
    {
        return await _db.Set<T>().FirstOrDefaultAsync(i => i.Id == id, ct);
    }

    public async Task<bool> NameExistsAsync<T>(string name, int? exceptId, CancellationToken ct) where T : class, ICatalogItem
    {
        return await _db.Set<T>().AnyAsync(i => i.Name == name && i.Id != exceptId, ct);
    }

    public async Task<int> NextIdAsync<T>(CancellationToken ct) where T : class, ICatalogItem
    {
        return await _db.Set<T>().MaxAsync(i => (int?)i.Id, ct) + 1 ?? 1;
    }

    public void Add<T>(T item) where T : class, ICatalogItem
    {
        _db.Set<T>().Add(item);
    }

    public async Task SaveAsync(CancellationToken ct)
    {
        await _db.SaveChangesAsync(ct);
    }
}
