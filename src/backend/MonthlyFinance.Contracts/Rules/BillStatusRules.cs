namespace MonthlyFinance.Contracts.Rules;

public static class BillStatusRules
{
    public static decimal Balance(decimal planned, decimal paid)
    {
        return Math.Max(0m, planned - paid);
    }

    public static decimal Surplus(decimal planned, decimal paid, bool isInvestment = false)
    {
        return isInvestment ? 0m : Math.Max(0m, paid - planned);
    }

    public static BillStatus StatusOf(decimal planned, decimal paid, bool isInvestment = false)
    {
        if (paid <= 0m)
        {
            return BillStatus.Pending;
        }

        if (Balance(planned, paid) > 0m)
        {
            return BillStatus.Partial;
        }

        return Surplus(planned, paid, isInvestment) > 0m ? BillStatus.PaidWithInterest : BillStatus.Paid;
    }
}
