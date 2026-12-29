using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.UserBills;

public class UpdateUserBillHandler
{
    private readonly IUserBillRepository _bills;
    private readonly ICatalogReadPort _catalog;
    private readonly IValidator<UserBillRequest> _validator;

    public UpdateUserBillHandler(IUserBillRepository bills, ICatalogReadPort catalog, IValidator<UserBillRequest> validator)
    {
        _bills = bills;
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(Guid userId, Guid id, UserBillRequest request, CancellationToken ct)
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

        if (request.BillCategoryId != bill.BillCategoryId && !(await _catalog.GetAsync(ct)).HasActiveCategory(request.BillCategoryId))
        {
            return Result.Fail(CatalogMessages.InvalidCategory);
        }

        bill.Name = request.Name.Trim();
        bill.BillCategoryId = request.BillCategoryId;
        bill.DefaultAmount = request.DefaultAmount;
        bill.Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim();
        bill.DueDay = request.DueDay;
        bill.Institution = string.IsNullOrWhiteSpace(request.Institution) ? null : request.Institution.Trim();
        bill.RateText = string.IsNullOrWhiteSpace(request.RateText) ? null : request.RateText.Trim();
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }
}
