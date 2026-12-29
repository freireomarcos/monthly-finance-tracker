using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.Catalog;

public class CreateCardHandler
{
    private readonly ICatalogAdminRepository _catalog;
    private readonly IValidator<CardRequest> _validator;

    public CreateCardHandler(ICatalogAdminRepository catalog, IValidator<CardRequest> validator)
    {
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(CardRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var name = request.Name.Trim();
        if (await _catalog.CardNameExistsAsync(name, null, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        _catalog.Add(new Card { Id = await _catalog.NextCardIdAsync(ct), Name = name, IsActive = true });
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}

public class UpdateCardHandler
{
    private readonly ICatalogAdminRepository _catalog;
    private readonly IValidator<CardRequest> _validator;

    public UpdateCardHandler(ICatalogAdminRepository catalog, IValidator<CardRequest> validator)
    {
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result> Handle(int id, CardRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
        }

        var card = await _catalog.GetCardAsync(id, ct);
        if (card is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var name = request.Name.Trim();
        if (await _catalog.CardNameExistsAsync(name, id, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        card.Name = name;
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}

public class SetCardActiveHandler
{
    private readonly ICatalogAdminRepository _catalog;

    public SetCardActiveHandler(ICatalogAdminRepository catalog)
    {
        _catalog = catalog;
    }

    public async Task<Result> Handle(int id, SetActiveRequest request, CancellationToken ct)
    {
        var card = await _catalog.GetCardAsync(id, ct);
        if (card is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        card.IsActive = request.IsActive;
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}
