using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.MonthlyBills;

public class RegisterWithdrawalHandler
{
    public const string NotInvestmentMessage = "O resgate só vale para contas de investimento.";
    public const string ExceedsInvestedMessage = "O resgate não pode ser maior que o total investido nesta aplicação.";

    private readonly IMonthlyBillRepository _bills;
    private readonly MonthGuard _guard;
    private readonly ICatalogReadPort _catalog;
    private readonly IValidator<RegisterWithdrawalRequest> _validator;

    public RegisterWithdrawalHandler(IMonthlyBillRepository bills, MonthGuard guard, ICatalogReadPort catalog, IValidator<RegisterWithdrawalRequest> validator)
    {
        _bills = bills;
        _guard = guard;
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(Guid userId, Guid monthlyBillId, RegisterWithdrawalRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var bill = await _bills.GetAsync(userId, monthlyBillId, ct);
        if (bill is null || bill.UserBill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, bill.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        var categories = (await _catalog.GetAsync(ct)).Categories;
        if (!categories.Any(c => c.Id == bill.UserBill.BillCategoryId && c.IsInvestment))
        {
            return Result.Fail(NotInvestmentMessage);
        }

        if (request.Amount > await _bills.TotalInvestedAsync(userId, bill.UserBillId, ct))
        {
            return Result.Fail(ExceedsInvestedMessage);
        }

        _bills.AddWithdrawal(new Withdrawal
        {
            Id = SequentialGuid.New(),
            MonthlyBillId = bill.Id,
            Amount = request.Amount,
            Date = request.Date,
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim()
        });
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }
}
