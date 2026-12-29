using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Rules;

namespace MonthlyFinance.Features.MonthlyBills;

public class MonthGuard
{
    private readonly IMonthlyBillRepository _bills;

    public MonthGuard(IMonthlyBillRepository bills)
    {
        _bills = bills;
    }

    public async Task<Result> EnsureEditableAsync(Guid userId, DateOnly competence, CancellationToken ct)
    {
        var latest = await _bills.LatestCompetenceAsync(userId, ct);
        return CompetenceRules.IsEditable(competence, latest)
            ? Result.Ok()
            : Result.Fail(CompetenceRules.NotEditableMessage, "month-locked");
    }
}
