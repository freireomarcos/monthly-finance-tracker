using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.MonthlyBills;

public class ListMonthsHandler
{
    private readonly IMonthReader _reader;

    public ListMonthsHandler(IMonthReader reader)
    {
        _reader = reader;
    }

    public async Task<Result<IReadOnlyList<MonthSummaryDto>>> Handle(Guid userId, CancellationToken ct)
    {
        return Result<IReadOnlyList<MonthSummaryDto>>.Ok(await _reader.ListAsync(userId, ct));
    }
}
