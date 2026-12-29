using MonthlyFinance.Features.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MonthlyFinance.Features.Incomes;

public class IncomeRepository : IIncomeRepository
{
    private readonly MonthlyFinanceDbContext _db;

    public IncomeRepository(MonthlyFinanceDbContext db)
    {
        _db = db;
    }

    public async Task<Income?> GetAsync(Guid userId, Guid id, CancellationToken ct)
    {
        return await _db.Incomes.FirstOrDefaultAsync(i => i.Id == id && i.UserId == userId, ct);
    }

    public async Task<IReadOnlyList<Income>> ListAsync(Guid userId, DateOnly competence, CancellationToken ct)
    {
        return await _db.Incomes.AsNoTracking().Where(i => i.UserId == userId && i.Competence == competence).OrderBy(i => i.Id).ToListAsync(ct);
    }

    public void Add(Income income)
    {
        _db.Incomes.Add(income);
    }

    public void AddRange(IEnumerable<Income> incomes)
    {
        _db.Incomes.AddRange(incomes);
    }

    public void Remove(Income income)
    {
        _db.Incomes.Remove(income);
    }

    public async Task SaveAsync(CancellationToken ct)
    {
        await _db.SaveChangesAsync(ct);
    }
}
