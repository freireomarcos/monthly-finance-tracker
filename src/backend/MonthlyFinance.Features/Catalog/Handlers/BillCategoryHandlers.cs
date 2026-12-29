using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.Catalog;

public class CreateBillCategoryHandler
{
    private readonly ICatalogAdminRepository _catalog;
    private readonly IValidator<BillCategoryRequest> _validator;

    public CreateBillCategoryHandler(ICatalogAdminRepository catalog, IValidator<BillCategoryRequest> validator)
    {
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(BillCategoryRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var name = request.Name.Trim();
        if (await _catalog.CategoryNameExistsAsync(name, null, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        _catalog.Add(new BillCategory { Id = await _catalog.NextCategoryIdAsync(ct), Name = name, SortOrder = request.SortOrder, IsActive = true, IsInvestment = request.IsInvestment });
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}

public class UpdateBillCategoryHandler
{
    private readonly ICatalogAdminRepository _catalog;
    private readonly IValidator<BillCategoryRequest> _validator;

    public UpdateBillCategoryHandler(ICatalogAdminRepository catalog, IValidator<BillCategoryRequest> validator)
    {
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(int id, BillCategoryRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var category = await _catalog.GetCategoryAsync(id, ct);
        if (category is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var name = request.Name.Trim();
        if (await _catalog.CategoryNameExistsAsync(name, id, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        category.Name = name;
        category.SortOrder = request.SortOrder;
        category.IsInvestment = request.IsInvestment;
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}

public class SetBillCategoryActiveHandler
{
    private readonly ICatalogAdminRepository _catalog;

    public SetBillCategoryActiveHandler(ICatalogAdminRepository catalog)
    {
        _catalog = catalog;
    }

    public async Task<Result> Handle(int id, SetActiveRequest request, CancellationToken ct)
    {
        var category = await _catalog.GetCategoryAsync(id, ct);
        if (category is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        category.IsActive = request.IsActive;
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}
