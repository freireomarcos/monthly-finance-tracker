using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.MonthlyBills;

public class UpdateMonthlyBillHandler
{
    private readonly IMonthlyBillRepository _bills;
    private readonly MonthGuard _guard;
    private readonly IValidator<UpdateMonthlyBillRequest> _validator;

    public UpdateMonthlyBillHandler(IMonthlyBillRepository bills, MonthGuard guard, IValidator<UpdateMonthlyBillRequest> validator)
    {
        _bills = bills;
        _guard = guard;
        _validator = validator;
    }

    public async Task<Result> Handle(Guid userId, Guid id, UpdateMonthlyBillRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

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

        bill.PlannedAmount = request.PlannedAmount;
        bill.Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim();
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }
}
