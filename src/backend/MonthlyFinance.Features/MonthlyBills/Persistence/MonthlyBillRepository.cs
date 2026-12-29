using MonthlyFinance.Features.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MonthlyFinance.Features.MonthlyBills;

public class MonthlyBillRepository : IMonthlyBillRepository
{
    private readonly MonthlyFinanceDbContext _db;

    public MonthlyBillRepository(MonthlyFinanceDbContext db)
    {
        _db = db;
    }

    public async Task<DateOnly?> LatestCompetenceAsync(Guid userId, CancellationToken ct)
    {
        return await _db.MonthlyBills
            .Where(b => b.UserId == userId)
            .Select(b => (DateOnly?)b.Competence)
            .MaxAsync(ct);
    }

    public async Task<bool> ExistsAsync(Guid userId, DateOnly competence, CancellationToken ct)
    {
        return await _db.MonthlyBills.AnyAsync(b => b.UserId == userId && b.Competence == competence, ct);
    }

    public async Task<bool> HasUserBillAsync(Guid userBillId, DateOnly competence, CancellationToken ct)
    {
        return await _db.MonthlyBills.AnyAsync(b => b.UserBillId == userBillId && b.Competence == competence, ct);
    }

    public async Task<MonthlyBill?> GetAsync(Guid userId, Guid id, CancellationToken ct)
    {
        return await _db.MonthlyBills
            .Include(b => b.Payments)
            .Include(b => b.Withdrawals)
            .Include(b => b.UserBill)
            .FirstOrDefaultAsync(b => b.Id == id && b.UserId == userId, ct);
    }

    public async Task<IReadOnlyList<MonthlyBill>> ListWithBillAsync(Guid userId, DateOnly competence, CancellationToken ct)
    {
        return await _db.MonthlyBills
            .AsNoTracking()
            .Include(b => b.UserBill)
            .Where(b => b.UserId == userId && b.Competence == competence)
            .ToListAsync(ct);
    }

    public async Task<Payment?> GetPaymentAsync(Guid userId, Guid paymentId, CancellationToken ct)
    {
        return await _db.Payments
            .FirstOrDefaultAsync(p => p.Id == paymentId && _db.MonthlyBills.Any(b => b.Id == p.MonthlyBillId && b.UserId == userId), ct);
    }

    public async Task<Withdrawal?> GetWithdrawalAsync(Guid userId, Guid withdrawalId, CancellationToken ct)
    {
        return await _db.Withdrawals
            .FirstOrDefaultAsync(w => w.Id == withdrawalId && _db.MonthlyBills.Any(b => b.Id == w.MonthlyBillId && b.UserId == userId), ct);
    }

    public async Task<decimal> TotalInvestedAsync(Guid userId, Guid userBillId, CancellationToken ct)
    {
        var contributed = await _db.Payments
            .Where(p => _db.MonthlyBills.Any(b => b.Id == p.MonthlyBillId && b.UserId == userId && b.UserBillId == userBillId))
            .SumAsync(p => (decimal?)p.Amount, ct) ?? 0m;
        var withdrawn = await _db.Withdrawals
            .Where(w => _db.MonthlyBills.Any(b => b.Id == w.MonthlyBillId && b.UserId == userId && b.UserBillId == userBillId))
            .SumAsync(w => (decimal?)w.Amount, ct) ?? 0m;
        return contributed - withdrawn;
    }

    public void Add(MonthlyBill bill)
    {
        _db.MonthlyBills.Add(bill);
    }

    public void AddRange(IEnumerable<MonthlyBill> bills)
    {
        _db.MonthlyBills.AddRange(bills);
    }

    public void Remove(MonthlyBill bill)
    {
        _db.MonthlyBills.Remove(bill);
    }

    public void AddPayment(Payment payment)
    {
        _db.Payments.Add(payment);
    }

    public void RemovePayment(Payment payment)
    {
        _db.Payments.Remove(payment);
    }

    public void AddWithdrawal(Withdrawal withdrawal)
    {
        _db.Withdrawals.Add(withdrawal);
    }

    public void RemoveWithdrawal(Withdrawal withdrawal)
    {
        _db.Withdrawals.Remove(withdrawal);
    }

    public async Task SaveAsync(CancellationToken ct)
    {
        await _db.SaveChangesAsync(ct);
    }
}
