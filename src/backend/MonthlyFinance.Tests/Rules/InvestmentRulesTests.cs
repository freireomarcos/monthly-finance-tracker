using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Rules;

namespace MonthlyFinance.Tests.Rules;

public class InvestmentRulesTests
{
    private static readonly DateOnly Jan = new(2027, 1, 1);

    private static InvestmentLine Line(string name, string? institution, decimal contributed, decimal withdrawn = 0m, bool active = true)
    {
        return new InvestmentLine(Guid.NewGuid(), name, institution, null, active, contributed, withdrawn, null);
    }

    [Fact]
    public void Summarize_totals_are_contributions_minus_withdrawals()
    {
        var lines = new[] { Line("Reserva", "Pic Pay", 1000m, 200m), Line("CDB", "C6", 500m) };

        var summary = InvestmentRules.Summarize(lines, Array.Empty<MonthContribution>(), null, 0m);

        Assert.Equal(1300m, summary.Total);
        Assert.Equal(1500m, summary.Contributed);
        Assert.Equal(200m, summary.Withdrawn);
        Assert.Null(summary.IncomeSharePercent);
    }

    [Fact]
    public void Summarize_computes_month_year_average_and_income_share()
    {
        var months = new[]
        {
            new MonthContribution(new DateOnly(2026, 11, 1), 300m),
            new MonthContribution(new DateOnly(2026, 12, 1), 500m),
            new MonthContribution(Jan, 700m)
        };

        var summary = InvestmentRules.Summarize(new[] { Line("Reserva", null, 1500m) }, months, Jan, 7000m);

        Assert.Equal(700m, summary.ContributedThisMonth);
        Assert.Equal(700m, summary.ContributedThisYear);
        Assert.Equal(500m, summary.MonthlyAverage);
        Assert.Equal(10m, summary.IncomeSharePercent);
    }

    [Fact]
    public void Summarize_average_uses_only_the_last_twelve_months()
    {
        var months = new[] { new MonthContribution(new DateOnly(2025, 12, 1), 9999m), new MonthContribution(new DateOnly(2026, 1, 1), 9999m), new MonthContribution(new DateOnly(2026, 2, 1), 100m), new MonthContribution(Jan, 300m) };

        var summary = InvestmentRules.Summarize(Array.Empty<InvestmentLine>(), months, Jan, 0m);

        Assert.Equal(200m, summary.MonthlyAverage);
    }

    [Fact]
    public void Summarize_groups_by_institution_and_hides_empty_ones()
    {
        var lines = new[] { Line("A", "Pic Pay", 500m), Line("B", "pic pay", 300m), Line("C", "C6", 100m, 100m), Line("D", " ", 50m) };

        var summary = InvestmentRules.Summarize(lines, Array.Empty<MonthContribution>(), null, 0m);

        Assert.Equal(2, summary.ByInstitution.Count);
        Assert.Equal(800m, summary.ByInstitution[0].Total);
        Assert.Equal(InvestmentRules.NoInstitution, summary.ByInstitution[1].Institution);
    }

    [Fact]
    public void Summarize_orders_active_investments_first_then_by_total()
    {
        var lines = new[] { Line("Antiga", null, 9000m, active: false), Line("Pequena", null, 10m), Line("Grande", null, 500m) };

        var summary = InvestmentRules.Summarize(lines, Array.Empty<MonthContribution>(), null, 0m);

        Assert.Equal(new[] { "Grande", "Pequena", "Antiga" }, summary.Investments.Select(i => i.Name).ToArray());
    }

    [Fact]
    public void Summarize_opening_adds_to_total_and_institution_but_not_to_contributions_or_average()
    {
        var months = new[] { new MonthContribution(Jan, 500m) };
        var lines = new[] { new InvestmentLine(Guid.NewGuid(), "Reserva", "Pic Pay", null, true, 500m, 100m, null) };
        var openings = new[] { new OpeningDto(Guid.NewGuid(), "Poupança", "Pic Pay", null, 30000m, Jan, null) };

        var summary = InvestmentRules.Summarize(lines, months, Jan, 10000m, openings);

        Assert.Equal(30400m, summary.Total);
        Assert.Equal(30000m, summary.Opening);
        Assert.Equal(500m, summary.Contributed);
        Assert.Equal(500m, summary.ContributedThisMonth);
        Assert.Equal(500m, summary.MonthlyAverage);
        Assert.Equal(400m, summary.Investments[0].Total);
        Assert.Equal(30400m, summary.ByInstitution[0].Total);
    }

    [Fact]
    public void Summarize_hides_lines_without_any_movement()
    {
        var lines = new[]
        {
            new InvestmentLine(Guid.NewGuid(), "Poupanca", null, null, true, 0m, 0m, null),
            new InvestmentLine(Guid.NewGuid(), "Reserva", null, null, true, 300m, 0m, null)
        };

        var summary = InvestmentRules.Summarize(lines, Array.Empty<MonthContribution>(), null, 0m);

        Assert.Single(summary.Investments);
        Assert.Equal("Reserva", summary.Investments[0].Name);
    }
}
