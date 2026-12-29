namespace MonthlyFinance.Features.MonthlyBills;

public interface IMonthlyBillRepository
{
    Task<DateOnly?> LatestCompetenceAsync(Guid userId, CancellationToken ct);

    Task<bool> ExistsAsync(Guid userId, DateOnly competence, CancellationToken ct);

    Task<bool> HasUserBillAsync(Guid userBillId, DateOnly competence, CancellationToken ct);

    Task<MonthlyBill?> GetAsync(Guid userId, Guid id, CancellationToken ct);

    Task<IReadOnlyList<MonthlyBill>> ListWithBillAsync(Guid userId, DateOnly competence, CancellationToken ct);

    Task<Payment?> GetPaymentAsync(Guid userId, Guid paymentId, CancellationToken ct);

    void Add(MonthlyBill bill);

    void AddRange(IEnumerable<MonthlyBill> bills);

    void Remove(MonthlyBill bill);

    void AddPayment(Payment payment);

    void RemovePayment(Payment payment);

    Task SaveAsync(CancellationToken ct);
}
