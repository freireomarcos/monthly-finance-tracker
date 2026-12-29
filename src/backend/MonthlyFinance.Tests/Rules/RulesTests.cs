using MonthlyFinance.Contracts.Rules;

namespace MonthlyFinance.Tests.Rules;

public class BillStatusRulesTests
{
    [Theory]
    [InlineData(100, 0, BillStatus.Pending)]
    [InlineData(100, 40, BillStatus.Partial)]
    [InlineData(100, 100, BillStatus.Paid)]
    [InlineData(100, 115.5, BillStatus.PaidWithInterest)]
    [InlineData(0, 30, BillStatus.PaidWithInterest)]
    public void StatusOf_follows_planned_and_paid(double planned, double paid, BillStatus expected)
    {
        Assert.Equal(expected, BillStatusRules.StatusOf((decimal)planned, (decimal)paid));
    }

    [Fact]
    public void Balance_and_surplus_never_go_negative()
    {
        Assert.Equal(0m, BillStatusRules.Balance(100m, 130m));
        Assert.Equal(30m, BillStatusRules.Surplus(100m, 130m));
        Assert.Equal(60m, BillStatusRules.Balance(100m, 40m));
        Assert.Equal(0m, BillStatusRules.Surplus(100m, 40m));
    }
}

public class CompetenceRulesTests
{
    [Fact]
    public void Of_returns_first_day_and_next_moves_one_month()
    {
        var competence = CompetenceRules.Of(new DateOnly(2026, 12, 23));

        Assert.Equal(new DateOnly(2026, 12, 1), competence);
        Assert.Equal(new DateOnly(2027, 1, 1), CompetenceRules.Next(competence));
    }

    [Fact]
    public void Due_date_uses_the_competence_and_clamps_to_the_last_day_of_the_month()
    {
        Assert.Null(CompetenceRules.DueDateOf(new DateOnly(2026, 12, 1), null));
        Assert.Equal(new DateOnly(2026, 12, 10), CompetenceRules.DueDateOf(new DateOnly(2026, 12, 1), 10));
        Assert.Equal(new DateOnly(2027, 2, 28), CompetenceRules.DueDateOf(new DateOnly(2027, 2, 1), 31));
    }

    [Fact]
    public void Only_the_latest_month_is_editable()
    {
        var latest = new DateOnly(2027, 1, 1);

        Assert.True(CompetenceRules.IsEditable(latest, latest));
        Assert.False(CompetenceRules.IsEditable(new DateOnly(2026, 12, 1), latest));
        Assert.False(CompetenceRules.IsEditable(latest, null));
    }

    [Theory]
    [InlineData("2027-01", true)]
    [InlineData("2027-13", false)]
    [InlineData("janeiro", false)]
    [InlineData(null, false)]
    public void TryParse_accepts_only_year_month(string? text, bool expected)
    {
        Assert.Equal(expected, CompetenceRules.TryParse(text, out _));
    }
}

public class MonthTotalsTests
{
    [Fact]
    public void Compute_sums_bills_and_incomes_and_projects_balance()
    {
        var bills = new[] { new BillAmounts(100m, 100m), new BillAmounts(200m, 50m), new BillAmounts(300m, 330m) };
        var incomes = new[] { new IncomeAmount(1000m), new IncomeAmount(500m) };

        var totals = MonthTotals.Compute(bills, incomes);

        Assert.Equal(600m, totals.Planned);
        Assert.Equal(480m, totals.Paid);
        Assert.Equal(150m, totals.Due);
        Assert.Equal(30m, totals.Surplus);
        Assert.Equal(1500m, totals.IncomePlanned);
        Assert.Equal(870m, totals.Projected);
    }

    [Fact]
    public void Compute_of_nothing_is_zero()
    {
        var totals = MonthTotals.Compute(Array.Empty<BillAmounts>(), Array.Empty<IncomeAmount>());

        Assert.Equal(0m, totals.Projected);
    }

    [Fact]
    public void Compute_separates_investments_from_bills()
    {
        var bills = new[] { new BillAmounts(1000m, 400m), new BillAmounts(500m, 500m, true), new BillAmounts(200m, 300m, true) };
        var incomes = new[] { new IncomeAmount(3000m) };

        var totals = MonthTotals.Compute(bills, incomes, 150m);

        Assert.Equal(1000m, totals.Planned);
        Assert.Equal(400m, totals.Paid);
        Assert.Equal(600m, totals.Due);
        Assert.Equal(0m, totals.Surplus);
        Assert.Equal(700m, totals.InvestmentPlanned);
        Assert.Equal(800m, totals.Invested);
        Assert.Equal(150m, totals.Withdrawn);
        Assert.Equal(1300m, totals.Projected);
    }

    [Fact]
    public void Investment_paid_above_plan_has_no_surplus_and_is_not_paid_with_interest()
    {
        Assert.Equal(0m, BillStatusRules.Surplus(100m, 150m, true));
        Assert.Equal(BillStatus.Paid, BillStatusRules.StatusOf(100m, 150m, true));
        Assert.Equal(50m, BillStatusRules.Surplus(100m, 150m));
        Assert.Equal(BillStatus.PaidWithInterest, BillStatusRules.StatusOf(100m, 150m));
    }
}
