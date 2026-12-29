using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.MonthlyBills;

public class RegisterPaymentHandler
{
    private readonly IMonthlyBillRepository _bills;
    private readonly MonthGuard _guard;
    private readonly ICatalogReadPort _catalog;
    private readonly IValidator<RegisterPaymentRequest> _validator;

    public RegisterPaymentHandler(IMonthlyBillRepository bills, MonthGuard guard, ICatalogReadPort catalog, IValidator<RegisterPaymentRequest> validator)
    {
        _bills = bills;
        _guard = guard;
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(Guid userId, Guid monthlyBillId, RegisterPaymentRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        if (!(await _catalog.GetAsync(ct)).HasActivePaymentMethod(request.PaymentMethodId))
        {
            return Result.Fail(CatalogMessages.InvalidPaymentMethod);
        }

        var bill = await _bills.GetAsync(userId, monthlyBillId, ct);
        if (bill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, bill.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        _bills.AddPayment(new Payment
        {
            Id = SequentialGuid.New(),
            MonthlyBillId = bill.Id,
            Amount = request.Amount,
            PaidAt = request.PaidAt,
            PaymentMethodId = request.PaymentMethodId,
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim()
        });
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }
}
