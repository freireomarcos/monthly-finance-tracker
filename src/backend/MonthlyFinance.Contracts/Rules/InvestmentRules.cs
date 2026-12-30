using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Contracts.Rules;

public sealed record InvestmentLine(Guid UserBillId, string Name, string? Institution, string? RateText, bool IsActive, decimal Contributed, decimal Withdrawn, DateOnly? LastContribution);

public sealed record MonthContribution(DateOnly Competence, decimal Amount);

public static class InvestmentRules
{
    public const string NoInstitution = "Sem instituição";
    public const int AverageMonths = 12;

    public static InvestmentSummaryDto Summarize(IReadOnlyList<InvestmentLine> lines, IReadOnlyList<MonthContribution> months, DateOnly? latest, decimal latestIncome, IReadOnlyList<OpeningDto>? openings = null)
    {
        var openingList = openings ?? Array.Empty<OpeningDto>();
        var opening = openingList.Sum(o => o.Amount);
        var contributed = lines.Sum(l => l.Contributed);
        var withdrawn = lines.Sum(l => l.Withdrawn);
        var thisMonth = 0m;
        var thisYear = 0m;
        var average = 0m;
        decimal? share = null;

        if (latest is not null)
        {
            var current = latest.Value;
            thisMonth = months.Where(m => m.Competence == current).Sum(m => m.Amount);
            thisYear = months.Where(m => m.Competence.Year == current.Year && m.Competence <= current).Sum(m => m.Amount);
            var window = months.Where(m => m.Competence > current.AddMonths(-AverageMonths) && m.Competence <= current).ToList();
            average = window.Count == 0 ? 0m : window.Sum(m => m.Amount) / window.Count;
            share = latestIncome > 0 ? thisMonth / latestIncome * 100m : null;
        }

        var investments = lines
            .Where(l => l.Contributed != 0m || l.Withdrawn != 0m)
            .Select(l => new InvestmentLineDto(l.UserBillId, l.Name, l.Institution, l.RateText, l.IsActive, l.Contributed, l.Withdrawn, l.Contributed - l.Withdrawn, l.LastContribution))
            .OrderByDescending(l => l.IsActive)
            .ThenByDescending(l => l.Total)
            .ThenBy(l => l.Name, StringComparer.CurrentCultureIgnoreCase)
            .ToList();

        var holdings = investments
            .Select(l => (l.Institution, l.Total))
            .Concat(openingList.Select(o => (o.Institution, o.Amount)));
        var byInstitution = holdings
            .GroupBy(h => string.IsNullOrWhiteSpace(h.Institution) ? NoInstitution : h.Institution!.Trim(), StringComparer.CurrentCultureIgnoreCase)
            .Select(g => new InstitutionTotalDto(g.Key, g.Sum(h => h.Item2)))
            .Where(i => i.Total > 0m)
            .OrderByDescending(i => i.Total)
            .ToList();

        return new InvestmentSummaryDto(latest, opening + contributed - withdrawn, contributed, withdrawn, thisMonth, thisYear, average, share, investments, byInstitution, opening, openingList);
    }
}
