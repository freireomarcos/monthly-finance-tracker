using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.MonthlyBills;

namespace MonthlyFinance.Features.Incomes;

public class RemoveIncomeHandler
{
    private readonly IIncomeRepository _incomes;
    private readonly MonthGuard _guard;

    public RemoveIncomeHandler(IIncomeRepository incomes, MonthGuard guard)
    {
        _incomes = incomes;
        _guard = guard;
    }

    public async Task<Result> Handle(Guid userId, Guid id, CancellationToken ct)
    {
        var income = await _incomes.GetAsync(userId, id, ct);
        if (income is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, income.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        _incomes.Remove(income);
        await _incomes.SaveAsync(ct);
        return Result.Ok();
    }
}
