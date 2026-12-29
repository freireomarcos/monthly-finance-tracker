using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Contracts.Rules;

public sealed record BillAmounts(decimal Planned, decimal Paid);

public sealed record IncomeAmount(decimal Amount, bool IsReceived);

public static class MonthTotals
{
    public static MonthTotalsDto Compute(IEnumerable<BillAmounts> bills, IEnumerable<IncomeAmount> incomes)
    {
        var planned = 0m;
        var paid = 0m;
        var due = 0m;
        var surplus = 0m;
        foreach (var bill in bills)
        {
            planned += bill.Planned;
            paid += bill.Paid;
            due += BillStatusRules.Balance(bill.Planned, bill.Paid);
            surplus += BillStatusRules.Surplus(bill.Planned, bill.Paid);
        }

        var incomePlanned = 0m;
        var incomeReceived = 0m;
        foreach (var income in incomes)
        {
            incomePlanned += income.Amount;
            incomeReceived += income.IsReceived ? income.Amount : 0m;
        }

        return new MonthTotalsDto(planned, paid, due, surplus, incomePlanned, incomeReceived, incomePlanned - planned - surplus);
    }
}
