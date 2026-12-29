using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.Investments;
using MonthlyFinance.Features.MonthlyBills;

namespace MonthlyFinance.Features.Reports;

public class GetMonthReportHandler
{
    private readonly IMonthReader _months;
    private readonly IInvestmentReader _investments;
    private readonly IMonthReportPdfPort _pdf;
    private readonly TimeProvider _time;

    public GetMonthReportHandler(IMonthReader months, IInvestmentReader investments, IMonthReportPdfPort pdf, TimeProvider time)
    {
        _months = months;
        _investments = investments;
        _pdf = pdf;
        _time = time;
    }

    public async Task<Result<MonthReportFile>> Handle(Guid userId, DateOnly competence, CancellationToken ct)
    {
        var summaries = await _months.ListAsync(userId, ct);
        var latest = summaries.Select(s => (DateOnly?)s.Competence).Max();
        var detail = await _months.GetAsync(userId, competence, latest, ct);
        if (detail is null)
        {
            return Result<MonthReportFile>.Fail(CommonMessages.NotFound);
        }

        var previousCompetence = competence.AddMonths(-1);
        var previous = summaries.Any(s => s.Competence == previousCompetence)
            ? await _months.GetAsync(userId, previousCompetence, latest, ct)
            : null;
        var investments = await _investments.GetAsync(userId, ct);
        var model = new MonthReportModel(detail, previous, investments, _time.GetLocalNow());
        var content = await _pdf.GenerateAsync(model, ct);
        return Result<MonthReportFile>.Ok(new MonthReportFile(content, $"resumo-{competence:yyyy-MM}.pdf"));
    }
}
