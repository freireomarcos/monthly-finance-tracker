using MonthlyFinance.Features.Incomes;
using MonthlyFinance.Features.MonthlyBills;
using MonthlyFinance.Features.UserBills;

namespace MonthlyFinance.Tests.Support;

public sealed class FakeStore
{
    public List<UserBill> UserBills { get; } = new();
    public List<MonthlyBill> MonthlyBills { get; } = new();
    public List<Income> Incomes { get; } = new();

    public UserBill AddUserBill(Guid userId, string name, decimal amount, bool active = true, int? templateId = null)
    {
        var bill = new UserBill { Id = Guid.NewGuid(), UserId = userId, Name = name, DefaultAmount = amount, IsActive = active, BillCategoryId = 1, BillTemplateId = templateId };
        UserBills.Add(bill);
        return bill;
    }

    public MonthlyBill AddMonthlyBill(UserBill userBill, DateOnly competence, decimal planned)
    {
        var bill = new MonthlyBill { Id = Guid.NewGuid(), UserId = userBill.UserId, UserBillId = userBill.Id, UserBill = userBill, Competence = competence, PlannedAmount = planned };
        MonthlyBills.Add(bill);
        return bill;
    }
}

public sealed class FakeUserBillRepository : IUserBillRepository
{
    private readonly FakeStore _store;

    public FakeUserBillRepository(FakeStore store)
    {
        _store = store;
    }

    public Task<UserBill?> GetAsync(Guid userId, Guid id, CancellationToken ct)
    {
        return Task.FromResult(_store.UserBills.FirstOrDefault(b => b.Id == id && b.UserId == userId));
    }

    public Task<IReadOnlyList<UserBill>> ListAsync(Guid userId, CancellationToken ct)
    {
        return Task.FromResult<IReadOnlyList<UserBill>>(_store.UserBills.Where(b => b.UserId == userId).ToList());
    }

    public Task<IReadOnlyList<UserBill>> ListActiveAsync(Guid userId, CancellationToken ct)
    {
        return Task.FromResult<IReadOnlyList<UserBill>>(_store.UserBills.Where(b => b.UserId == userId && b.IsActive).ToList());
    }

    public Task<IReadOnlyList<int>> LinkedTemplateIdsAsync(Guid userId, CancellationToken ct)
    {
        return Task.FromResult<IReadOnlyList<int>>(_store.UserBills.Where(b => b.UserId == userId && b.BillTemplateId != null).Select(b => b.BillTemplateId!.Value).ToList());
    }

    public void AddRange(IEnumerable<UserBill> bills)
    {
        _store.UserBills.AddRange(bills);
    }

    public Task SaveAsync(CancellationToken ct)
    {
        return Task.CompletedTask;
    }
}

public sealed class FakeMonthlyBillRepository : IMonthlyBillRepository
{
    private readonly FakeStore _store;

    public FakeMonthlyBillRepository(FakeStore store)
    {
        _store = store;
    }

    public Task<DateOnly?> LatestCompetenceAsync(Guid userId, CancellationToken ct)
    {
        var months = _store.MonthlyBills.Where(b => b.UserId == userId).Select(b => b.Competence).ToList();
        return Task.FromResult<DateOnly?>(months.Count == 0 ? null : months.Max());
    }

    public Task<bool> ExistsAsync(Guid userId, DateOnly competence, CancellationToken ct)
    {
        return Task.FromResult(_store.MonthlyBills.Any(b => b.UserId == userId && b.Competence == competence));
    }

    public Task<bool> HasUserBillAsync(Guid userBillId, DateOnly competence, CancellationToken ct)
    {
        return Task.FromResult(_store.MonthlyBills.Any(b => b.UserBillId == userBillId && b.Competence == competence));
    }

    public Task<MonthlyBill?> GetAsync(Guid userId, Guid id, CancellationToken ct)
    {
        return Task.FromResult(_store.MonthlyBills.FirstOrDefault(b => b.Id == id && b.UserId == userId));
    }

    public Task<IReadOnlyList<MonthlyBill>> ListWithBillAsync(Guid userId, DateOnly competence, CancellationToken ct)
    {
        var bills = _store.MonthlyBills.Where(b => b.UserId == userId && b.Competence == competence).ToList();
        foreach (var bill in bills)
        {
            bill.UserBill = _store.UserBills.First(u => u.Id == bill.UserBillId);
        }

        return Task.FromResult<IReadOnlyList<MonthlyBill>>(bills);
    }

    public Task<Payment?> GetPaymentAsync(Guid userId, Guid paymentId, CancellationToken ct)
    {
        var payment = _store.MonthlyBills.Where(b => b.UserId == userId).SelectMany(b => b.Payments).FirstOrDefault(p => p.Id == paymentId);
        return Task.FromResult(payment);
    }

    public void Add(MonthlyBill bill)
    {
        _store.MonthlyBills.Add(bill);
    }

    public void AddRange(IEnumerable<MonthlyBill> bills)
    {
        _store.MonthlyBills.AddRange(bills);
    }

    public void Remove(MonthlyBill bill)
    {
        _store.MonthlyBills.Remove(bill);
    }

    public Task<Withdrawal?> GetWithdrawalAsync(Guid userId, Guid withdrawalId, CancellationToken ct)
    {
        var withdrawal = _store.MonthlyBills.Where(b => b.UserId == userId).SelectMany(b => b.Withdrawals).FirstOrDefault(w => w.Id == withdrawalId);
        return Task.FromResult(withdrawal);
    }

    public Task<decimal> TotalInvestedAsync(Guid userId, Guid userBillId, CancellationToken ct)
    {
        var bills = _store.MonthlyBills.Where(b => b.UserId == userId && b.UserBillId == userBillId).ToList();
        return Task.FromResult(bills.Sum(b => b.Payments.Sum(p => p.Amount)) - bills.Sum(b => b.Withdrawals.Sum(w => w.Amount)));
    }

    public void AddWithdrawal(Withdrawal withdrawal)
    {
        _store.MonthlyBills.First(b => b.Id == withdrawal.MonthlyBillId).Withdrawals.Add(withdrawal);
    }

    public void RemoveWithdrawal(Withdrawal withdrawal)
    {
        _store.MonthlyBills.First(b => b.Id == withdrawal.MonthlyBillId).Withdrawals.Remove(withdrawal);
    }

    public void AddPayment(Payment payment)
    {
        _store.MonthlyBills.First(b => b.Id == payment.MonthlyBillId).Payments.Add(payment);
    }

    public void RemovePayment(Payment payment)
    {
        _store.MonthlyBills.First(b => b.Id == payment.MonthlyBillId).Payments.Remove(payment);
    }

    public Task SaveAsync(CancellationToken ct)
    {
        return Task.CompletedTask;
    }
}

public sealed class FakeIncomeRepository : IIncomeRepository
{
    private readonly FakeStore _store;

    public FakeIncomeRepository(FakeStore store)
    {
        _store = store;
    }

    public Task<Income?> GetAsync(Guid userId, Guid id, CancellationToken ct)
    {
        return Task.FromResult(_store.Incomes.FirstOrDefault(i => i.Id == id && i.UserId == userId));
    }

    public Task<IReadOnlyList<Income>> ListAsync(Guid userId, DateOnly competence, CancellationToken ct)
    {
        return Task.FromResult<IReadOnlyList<Income>>(_store.Incomes.Where(i => i.UserId == userId && i.Competence == competence).ToList());
    }

    public void Add(Income income)
    {
        _store.Incomes.Add(income);
    }

    public void AddRange(IEnumerable<Income> incomes)
    {
        _store.Incomes.AddRange(incomes);
    }

    public void Remove(Income income)
    {
        _store.Incomes.Remove(income);
    }

    public Task SaveAsync(CancellationToken ct)
    {
        return Task.CompletedTask;
    }
}

public sealed class FixedTimeProvider : TimeProvider
{
    private readonly DateTimeOffset _now;

    public FixedTimeProvider(DateTimeOffset now)
    {
        _now = now;
    }

    public override DateTimeOffset GetUtcNow()
    {
        return _now;
    }

    public override TimeZoneInfo LocalTimeZone => TimeZoneInfo.Utc;
}
