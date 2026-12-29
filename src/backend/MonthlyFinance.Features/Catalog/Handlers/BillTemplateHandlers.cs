using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.Catalog;

public class CreateBillTemplateHandler
{
    private readonly ICatalogAdminRepository _catalog;
    private readonly IValidator<BillTemplateRequest> _validator;

    public CreateBillTemplateHandler(ICatalogAdminRepository catalog, IValidator<BillTemplateRequest> validator)
    {
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(BillTemplateRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var category = await _catalog.GetCategoryAsync(request.BillCategoryId, ct);
        if (category is null || !category.IsActive)
        {
            return Result.Fail(CatalogMessages.InvalidCategory);
        }

        var name = request.Name.Trim();
        if (await _catalog.TemplateNameExistsAsync(name, null, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        _catalog.Add(new BillTemplate
        {
            Id = await _catalog.NextTemplateIdAsync(ct),
            Name = name,
            BillCategoryId = request.BillCategoryId,
            DefaultAmount = request.DefaultAmount,
            IsActive = true
        });
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}

public class UpdateBillTemplateHandler
{
    private readonly ICatalogAdminRepository _catalog;
    private readonly IValidator<BillTemplateRequest> _validator;

    public UpdateBillTemplateHandler(ICatalogAdminRepository catalog, IValidator<BillTemplateRequest> validator)
    {
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(int id, BillTemplateRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var template = await _catalog.GetTemplateAsync(id, ct);
        if (template is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var category = await _catalog.GetCategoryAsync(request.BillCategoryId, ct);
        if (category is null || (!category.IsActive && category.Id != template.BillCategoryId))
        {
            return Result.Fail(CatalogMessages.InvalidCategory);
        }

        var name = request.Name.Trim();
        if (await _catalog.TemplateNameExistsAsync(name, id, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        template.Name = name;
        template.BillCategoryId = request.BillCategoryId;
        template.DefaultAmount = request.DefaultAmount;
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}

public class SetBillTemplateActiveHandler
{
    private readonly ICatalogAdminRepository _catalog;

    public SetBillTemplateActiveHandler(ICatalogAdminRepository catalog)
    {
        _catalog = catalog;
    }

    public async Task<Result> Handle(int id, SetActiveRequest request, CancellationToken ct)
    {
        var template = await _catalog.GetTemplateAsync(id, ct);
        if (template is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        template.IsActive = request.IsActive;
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}
