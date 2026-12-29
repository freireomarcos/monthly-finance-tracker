using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.MonthlyBills;

public interface IMonthReader
{
    Task<IReadOnlyList<MonthSummaryDto>> ListAsync(Guid userId, CancellationToken ct);

    Task<MonthDetailDto?> GetAsync(Guid userId, DateOnly competence, DateOnly? latest, CancellationToken ct);
}
