using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.Investments;
using MonthlyFinance.Features.MonthlyBills;
using MonthlyFinance.Features.Users;

namespace MonthlyFinance.Features.Reports;

public class GetMonthReportHandler
{
    private readonly IMonthReader _months;
    private readonly IInvestmentReader _investments;
    private readonly IUserRepository _users;
    private readonly IMonthReportPdfPort _pdf;
    private readonly TimeProvider _time;

    public GetMonthReportHandler(IMonthReader months, IInvestmentReader investments, IUserRepository users, IMonthReportPdfPort pdf, TimeProvider time)
    {
        _months = months;
        _investments = investments;
        _users = users;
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
        var generatedAt = _time.GetLocalNow();
        var model = new MonthReportModel(detail, previous, investments, generatedAt);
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
