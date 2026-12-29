using MonthlyFinance.Features.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MonthlyFinance.Features.UserBills;

public class UserBillRepository : IUserBillRepository
{
    private readonly MonthlyFinanceDbContext _db;

    public UserBillRepository(MonthlyFinanceDbContext db)
    {
        _db = db;
    }

    public async Task<UserBill?> GetAsync(Guid userId, Guid id, CancellationToken ct)
    {
        return await _db.UserBills.FirstOrDefaultAsync(b => b.Id == id && b.UserId == userId, ct);
    }

    public async Task<IReadOnlyList<UserBill>> ListAsync(Guid userId, CancellationToken ct)
    {
        return await _db.UserBills.AsNoTracking().Where(b => b.UserId == userId && !b.IsOneOff).OrderBy(b => b.Name).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<UserBill>> ListActiveAsync(Guid userId, CancellationToken ct)
    {
        return await _db.UserBills.AsNoTracking().Where(b => b.UserId == userId && b.IsActive).OrderBy(b => b.Name).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<int>> LinkedTemplateIdsAsync(Guid userId, CancellationToken ct)
    {
        return await _db.UserBills
            .Where(b => b.UserId == userId && b.BillTemplateId != null)
            .Select(b => b.BillTemplateId!.Value)
            .ToListAsync(ct);
    }

    public void AddRange(IEnumerable<UserBill> bills)
    {
        _db.UserBills.AddRange(bills);
    }

    public async Task SaveAsync(CancellationToken ct)
    {
        await _db.SaveChangesAsync(ct);
    }
}
