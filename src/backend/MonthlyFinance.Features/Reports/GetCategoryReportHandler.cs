using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.MonthlyBills;

namespace MonthlyFinance.Features.Reports;

public class GetCategoryReportHandler
{
    private readonly IMonthReader _reader;

    public GetCategoryReportHandler(IMonthReader reader)
    {
        _reader = reader;
    }

    public async Task<Result<IReadOnlyList<CategoryReportLineDto>>> Handle(Guid userId, DateOnly competence, CancellationToken ct)
    {
        var detail = await _reader.GetAsync(userId, competence, null, ct);
        if (detail is null)
        {
            return Result<IReadOnlyList<CategoryReportLineDto>>.Fail(CommonMessages.NotFound);
        }

        var lines = detail.Bills
            .GroupBy(b => new { b.BillCategoryId, b.BillCategoryName, b.IsInvestment })
            .Select(g => new CategoryReportLineDto(
                g.Key.BillCategoryId,
                g.Key.BillCategoryName,
                g.Sum(b => b.PlannedAmount),
                g.Sum(b => b.PaidAmount),
                g.Sum(b => b.Balance),
                g.Sum(b => b.Surplus),
                g.Key.IsInvestment))
            .ToList();
        return Result<IReadOnlyList<CategoryReportLineDto>>.Ok(lines);
    }
}
