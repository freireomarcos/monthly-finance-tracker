using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.MonthlyBills;

public class GetMonthHandler
{
    private readonly IMonthlyBillRepository _bills;
    private readonly IMonthReader _reader;

    public GetMonthHandler(IMonthlyBillRepository bills, IMonthReader reader)
    {
        _bills = bills;
        _reader = reader;
    }

    public async Task<Result<MonthDetailDto>> Handle(Guid userId, DateOnly competence, CancellationToken ct)
    {
        var latest = await _bills.LatestCompetenceAsync(userId, ct);
        var detail = await _reader.GetAsync(userId, competence, latest, ct);
        return detail is null
            ? Result<MonthDetailDto>.Fail(CommonMessages.NotFound)
            : Result<MonthDetailDto>.Ok(detail);
    }
}
