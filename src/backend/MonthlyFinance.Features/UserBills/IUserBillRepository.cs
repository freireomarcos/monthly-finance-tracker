namespace MonthlyFinance.Features.UserBills;

public interface IUserBillRepository
{
    Task<UserBill?> GetAsync(Guid userId, Guid id, CancellationToken ct);

    Task<IReadOnlyList<UserBill>> ListAsync(Guid userId, CancellationToken ct);

    Task<IReadOnlyList<UserBill>> ListActiveAsync(Guid userId, CancellationToken ct);

    Task<IReadOnlyList<int>> LinkedTemplateIdsAsync(Guid userId, CancellationToken ct);

    void AddRange(IEnumerable<UserBill> bills);

    Task SaveAsync(CancellationToken ct);
}
