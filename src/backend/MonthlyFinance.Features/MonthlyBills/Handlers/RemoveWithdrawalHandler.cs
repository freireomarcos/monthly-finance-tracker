using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.MonthlyBills;

public class RemoveWithdrawalHandler
{
    private readonly IMonthlyBillRepository _bills;
    private readonly MonthGuard _guard;

    public RemoveWithdrawalHandler(IMonthlyBillRepository bills, MonthGuard guard)
    {
        _bills = bills;
        _guard = guard;
    }

    public async Task<Result> Handle(Guid userId, Guid withdrawalId, CancellationToken ct)
    {
        var withdrawal = await _bills.GetWithdrawalAsync(userId, withdrawalId, ct);
        var bill = withdrawal is null ? null : await _bills.GetAsync(userId, withdrawal.MonthlyBillId, ct);
        if (withdrawal is null || bill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, bill.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        _bills.RemoveWithdrawal(withdrawal);
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }
}
