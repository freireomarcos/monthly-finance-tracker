using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.UserBills;

namespace MonthlyFinance.Features.MonthlyBills;

public class AddMonthlyBillHandler
{
    public const string InactiveMessage = "Ative a conta antes de incluí-la no mês.";
    public const string DuplicateMessage = "Esta conta já está neste mês.";

    private readonly IMonthlyBillRepository _bills;
    private readonly IUserBillRepository _userBills;
    private readonly MonthGuard _guard;
    private readonly IValidator<AddMonthlyBillRequest> _validator;

    public AddMonthlyBillHandler(IMonthlyBillRepository bills, IUserBillRepository userBills, MonthGuard guard, IValidator<AddMonthlyBillRequest> validator)
    {
        _bills = bills;
        _userBills = userBills;
        _guard = guard;
        _validator = validator;
    }

    public async Task<Result> Handle(Guid userId, DateOnly competence, AddMonthlyBillRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var editable = await _guard.EnsureEditableAsync(userId, competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        var userBill = await _userBills.GetAsync(userId, request.UserBillId, ct);
        if (userBill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        if (!userBill.IsActive)
        {
            return Result.Fail(InactiveMessage);
        }

        if (await _bills.HasUserBillAsync(userBill.Id, competence, ct))
        {
            return Result.Fail(DuplicateMessage);
        }

        _bills.Add(OpenMonthHandler.NewBill(userId, userBill.Id, competence, request.PlannedAmount));
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }
}
