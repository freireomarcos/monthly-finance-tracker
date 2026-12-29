using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Contracts.Rules;

public sealed record BillAmounts(decimal Planned, decimal Paid, bool IsInvestment = false);

public sealed record IncomeAmount(decimal Amount);

public static class MonthTotals
{
    public static MonthTotalsDto Compute(IEnumerable<BillAmounts> bills, IEnumerable<IncomeAmount> incomes, decimal withdrawn = 0m)
    {
        var planned = 0m;
        var paid = 0m;
        var due = 0m;
        var surplus = 0m;
        var investmentPlanned = 0m;
        var invested = 0m;
        foreach (var bill in bills)
        {
            if (bill.IsInvestment)
            {
                investmentPlanned += bill.Planned;
                invested += bill.Paid;
                continue;
            }

            planned += bill.Planned;
            paid += bill.Paid;
            due += BillStatusRules.Balance(bill.Planned, bill.Paid);
            surplus += BillStatusRules.Surplus(bill.Planned, bill.Paid);
        }

        var incomePlanned = 0m;
        foreach (var income in incomes)
        {
            incomePlanned += income.Amount;
        }

        return new MonthTotalsDto(planned, paid, due, surplus, incomePlanned, investmentPlanned, invested, withdrawn, incomePlanned - planned - investmentPlanned - surplus);
    }
}
