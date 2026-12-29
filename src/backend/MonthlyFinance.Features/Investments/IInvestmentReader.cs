using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Investments;

public interface IInvestmentReader
{
    Task<InvestmentSummaryDto> GetAsync(Guid userId, CancellationToken ct);
}
