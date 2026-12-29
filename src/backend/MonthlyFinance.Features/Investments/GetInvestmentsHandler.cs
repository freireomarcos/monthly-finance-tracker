using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Investments;

public class GetInvestmentsHandler
{
    private readonly IInvestmentReader _reader;

    public GetInvestmentsHandler(IInvestmentReader reader)
    {
        _reader = reader;
    }

    public async Task<Result<InvestmentSummaryDto>> Handle(Guid userId, CancellationToken ct)
    {
        return Result<InvestmentSummaryDto>.Ok(await _reader.GetAsync(userId, ct));
    }
}
