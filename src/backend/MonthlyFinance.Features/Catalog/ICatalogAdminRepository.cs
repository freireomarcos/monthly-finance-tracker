namespace MonthlyFinance.Features.Catalog;

public interface ICatalogAdminRepository
{
    Task<T?> GetAsync<T>(int id, CancellationToken ct) where T : class, ICatalogItem;

    Task<bool> NameExistsAsync<T>(string name, int? exceptId, CancellationToken ct) where T : class, ICatalogItem;

    Task<int> NextIdAsync<T>(CancellationToken ct) where T : class, ICatalogItem;

    void Add<T>(T item) where T : class, ICatalogItem;

    Task SaveAsync(CancellationToken ct);
}
