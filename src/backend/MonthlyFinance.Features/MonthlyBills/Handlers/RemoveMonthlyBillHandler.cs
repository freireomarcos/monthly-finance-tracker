using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.MonthlyBills;

public class RemoveMonthlyBillHandler
{
    public const string HasPaymentsMessage = "Não é possível remover do mês uma conta com pagamentos ou resgates.";

    private readonly IMonthlyBillRepository _bills;
    private readonly MonthGuard _guard;

    public RemoveMonthlyBillHandler(IMonthlyBillRepository bills, MonthGuard guard)
    {
        _bills = bills;
        _guard = guard;
    }

    public async Task<Result> Handle(Guid userId, Guid id, CancellationToken ct)
    {
        var bill = await _bills.GetAsync(userId, id, ct);
        if (bill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, bill.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        if (bill.Payments.Count > 0 || bill.Withdrawals.Count > 0)
        {
            return Result.Fail(HasPaymentsMessage);
        }

        _bills.Remove(bill);
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }
}
