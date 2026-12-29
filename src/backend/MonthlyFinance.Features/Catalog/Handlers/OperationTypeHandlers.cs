using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.Catalog;

public class CreateOperationTypeHandler
{
    private readonly ICatalogAdminRepository _catalog;
    private readonly IValidator<OperationTypeRequest> _validator;

    public CreateOperationTypeHandler(ICatalogAdminRepository catalog, IValidator<OperationTypeRequest> validator)
    {
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(OperationTypeRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var name = request.Name.Trim();
        if (await _catalog.OperationTypeNameExistsAsync(name, null, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        _catalog.Add(new OperationType { Id = await _catalog.NextOperationTypeIdAsync(ct), Name = name, IsActive = true });
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}

public class UpdateOperationTypeHandler
{
    private readonly ICatalogAdminRepository _catalog;
    private readonly IValidator<OperationTypeRequest> _validator;

    public UpdateOperationTypeHandler(ICatalogAdminRepository catalog, IValidator<OperationTypeRequest> validator)
    {
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(int id, OperationTypeRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var operationType = await _catalog.GetOperationTypeAsync(id, ct);
        if (operationType is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var name = request.Name.Trim();
        if (await _catalog.OperationTypeNameExistsAsync(name, id, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        operationType.Name = name;
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}

public class SetOperationTypeActiveHandler
{
    private readonly ICatalogAdminRepository _catalog;

    public SetOperationTypeActiveHandler(ICatalogAdminRepository catalog)
    {
        _catalog = catalog;
    }

    public async Task<Result> Handle(int id, SetActiveRequest request, CancellationToken ct)
    {
        var operationType = await _catalog.GetOperationTypeAsync(id, ct);
        if (operationType is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        operationType.IsActive = request.IsActive;
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}
