using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.MonthlyBills;

public class RegisterPaymentHandler
{
    public const string AlreadySettledMessage = "Esta conta já está quitada. Desfaça o pagamento para registrar outro.";

    private readonly IMonthlyBillRepository _bills;
    private readonly ICatalogReadPort _catalog;
    private readonly IValidator<RegisterPaymentRequest> _validator;

    public RegisterPaymentHandler(IMonthlyBillRepository bills, ICatalogReadPort catalog, IValidator<RegisterPaymentRequest> validator)
    {
        _bills = bills;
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

        var categories = (await _catalog.GetAsync(ct)).Categories;
        var isInvestment = categories.Any(c => c.Id == bill.UserBill!.BillCategoryId && c.IsInvestment);
        var paid = bill.PaidAmount();
        if (!isInvestment && paid > 0m && paid >= bill.PlannedAmount)
        {
            return Result.Fail(AlreadySettledMessage);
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
