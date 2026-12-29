using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.UserBills;

namespace MonthlyFinance.Features.MonthlyBills;

public class AddOneOffBillHandler
{
    private readonly IMonthlyBillRepository _bills;
    private readonly IUserBillRepository _userBills;
    private readonly ICatalogReadPort _catalog;
    private readonly MonthGuard _guard;
    private readonly IValidator<AddOneOffBillRequest> _validator;

    public AddOneOffBillHandler(IMonthlyBillRepository bills, IUserBillRepository userBills, ICatalogReadPort catalog, MonthGuard guard, IValidator<AddOneOffBillRequest> validator)
    {
        _bills = bills;
        _userBills = userBills;
        _catalog = catalog;
        _guard = guard;
        _validator = validator;
    }

    public async Task<Result> Handle(Guid userId, DateOnly competence, AddOneOffBillRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        if (!(await _catalog.GetAsync(ct)).HasActiveCategory(request.BillCategoryId))
        {
            return Result.Fail(CatalogMessages.InvalidCategory);
        }

        var editable = await _guard.EnsureEditableAsync(userId, competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        var userBill = new UserBill
        {
            Id = SequentialGuid.New(),
            UserId = userId,
            BillCategoryId = request.BillCategoryId,
            Name = request.Name.Trim(),
            DefaultAmount = request.PlannedAmount,
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            DueDay = request.DueDay,
            IsActive = false,
            IsOneOff = true
        };
        _userBills.AddRange(new[] { userBill });
        _bills.Add(OpenMonthHandler.NewBill(userId, userBill.Id, competence, request.PlannedAmount));
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }
}
