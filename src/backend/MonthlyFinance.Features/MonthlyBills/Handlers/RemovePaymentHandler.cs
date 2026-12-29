using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.MonthlyBills;

public class RemovePaymentHandler
{
    private readonly IMonthlyBillRepository _bills;
    private readonly MonthGuard _guard;

    public RemovePaymentHandler(IMonthlyBillRepository bills, MonthGuard guard)
    {
        _bills = bills;
        _guard = guard;
    }

    public async Task<Result> Handle(Guid userId, Guid paymentId, CancellationToken ct)
    {
        var payment = await _bills.GetPaymentAsync(userId, paymentId, ct);
        var bill = payment is null ? null : await _bills.GetAsync(userId, payment.MonthlyBillId, ct);
        if (payment is null || bill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, bill.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        _bills.RemovePayment(payment);
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }
}
