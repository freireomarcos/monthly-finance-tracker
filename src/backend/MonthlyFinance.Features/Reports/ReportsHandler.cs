using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.Investments;
using MonthlyFinance.Features.MonthlyBills;
using MonthlyFinance.Features.Users;

namespace MonthlyFinance.Features.Reports;

public class ReportsHandler
{
    private const int HistoryMonths = 6;

    private readonly IMonthReader _months;
    private readonly IInvestmentReader _investments;
    private readonly IUserRepository _users;
    private readonly IMonthReportPdfPort _pdf;
    private readonly TimeProvider _time;

    public ReportsHandler(IMonthReader months, IInvestmentReader investments, IUserRepository users, IMonthReportPdfPort pdf, TimeProvider time)
    {
        _months = months;
        _investments = investments;
        _users = users;
        _pdf = pdf;
        _time = time;
    }

    public async Task<Result<IReadOnlyList<CategoryReportLineDto>>> Categories(Guid userId, DateOnly competence, CancellationToken ct)
    {
        var detail = await _months.GetAsync(userId, competence, null, ct);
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

    public async Task<Result<MonthReportFile>> MonthPdf(Guid userId, DateOnly competence, CancellationToken ct)
    {
        var summaries = await _months.ListAsync(userId, ct);
        var latest = summaries.Select(s => (DateOnly?)s.Competence).Max();
        var detail = await _months.GetAsync(userId, competence, latest, ct);
        if (detail is null)
        {
            return Result<MonthReportFile>.Fail(CommonMessages.NotFound);
        }

        var timeline = summaries.Where(s => s.Competence <= competence).OrderBy(s => s.Competence).ToList();
        var history = new List<MonthDetailDto>();
        foreach (var summary in timeline.TakeLast(HistoryMonths))
        {
            var item = summary.Competence == competence ? detail : await _months.GetAsync(userId, summary.Competence, latest, ct);
            if (item is not null)
            {
                history.Add(item);
            }
        }

        var previousCompetence = competence.AddMonths(-1);
        var previous = history.FirstOrDefault(h => h.Competence == previousCompetence)
            ?? (summaries.Any(s => s.Competence == previousCompetence) ? await _months.GetAsync(userId, previousCompetence, latest, ct) : null);
        var investments = await _investments.GetAsync(userId, ct);
        var generatedAt = _time.GetLocalNow();
        var model = new MonthReportModel(detail, previous, investments, generatedAt, timeline, history);
        var content = await _pdf.GenerateAsync(model, ct);
        var user = await _users.GetByIdAsync(userId, ct);
        return Result<MonthReportFile>.Ok(new MonthReportFile(content, FileNameOf(competence, user?.Name, generatedAt)));
    }

    public static string FileNameOf(DateOnly competence, string? userName, DateTimeOffset generatedAt)
    {
        var month = competence.ToString("MMMM_yyyy", new CultureInfo("pt-BR"));
        var user = Slug(userName);
        var stamp = generatedAt.ToString("yyyyMMdd_HHmmss", CultureInfo.InvariantCulture);
        return $"resumo_{Slug(month)}_{(user.Length == 0 ? "usuario" : user)}_{stamp}.pdf";
    }

    private static string Slug(string? text)
    {
        var decomposed = (text ?? string.Empty).Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var plain = new string(decomposed.Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark).ToArray());
        return Regex.Replace(plain, "[^a-z0-9]+", "_").Trim('_');
    }
}
