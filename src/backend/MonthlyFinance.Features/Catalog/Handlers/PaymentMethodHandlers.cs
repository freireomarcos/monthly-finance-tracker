using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.Catalog;

public class CreatePaymentMethodHandler
{
    private readonly ICatalogAdminRepository _catalog;
    private readonly IValidator<PaymentMethodRequest> _validator;

    public CreatePaymentMethodHandler(ICatalogAdminRepository catalog, IValidator<PaymentMethodRequest> validator)
    {
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(PaymentMethodRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var name = request.Name.Trim();
        if (await _catalog.PaymentMethodNameExistsAsync(name, null, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        _catalog.Add(new PaymentMethod { Id = await _catalog.NextPaymentMethodIdAsync(ct), Name = name, IsActive = true });
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}

public class UpdatePaymentMethodHandler
{
    private readonly ICatalogAdminRepository _catalog;
    private readonly IValidator<PaymentMethodRequest> _validator;

    public UpdatePaymentMethodHandler(ICatalogAdminRepository catalog, IValidator<PaymentMethodRequest> validator)
    {
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(int id, PaymentMethodRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var method = await _catalog.GetPaymentMethodAsync(id, ct);
        if (method is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var name = request.Name.Trim();
        if (await _catalog.PaymentMethodNameExistsAsync(name, id, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        method.Name = name;
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}

public class SetPaymentMethodActiveHandler
{
    private readonly ICatalogAdminRepository _catalog;

    public SetPaymentMethodActiveHandler(ICatalogAdminRepository catalog)
    {
        _catalog = catalog;
    }

    public async Task<Result> Handle(int id, SetActiveRequest request, CancellationToken ct)
    {
        var method = await _catalog.GetPaymentMethodAsync(id, ct);
        if (method is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        method.IsActive = request.IsActive;
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}
