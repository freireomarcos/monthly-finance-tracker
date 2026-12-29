using Microsoft.EntityFrameworkCore;

namespace MonthlyFinance.Features.Persistence;

public abstract class EfRepository<TEntity> where TEntity : class
{
    protected readonly MonthlyFinanceDbContext Db;
    protected readonly DbSet<TEntity> Set;

    protected EfRepository(MonthlyFinanceDbContext db, DbSet<TEntity> set)
    {
        Db = db;
        Set = set;
    }

    public virtual async Task AddAsync(TEntity entity, CancellationToken ct)
    {
        Set.Add(entity);
        await Db.SaveChangesAsync(ct);
    }

    public virtual async Task UpdateAsync(TEntity entity, CancellationToken ct)
    {
        await Db.SaveChangesAsync(ct);
    }

    public virtual async Task RemoveAsync(TEntity entity, CancellationToken ct)
    {
        Set.Remove(entity);
        await Db.SaveChangesAsync(ct);
    }
}
