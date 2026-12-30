using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.Catalog;

/// <summary>Leitura do catalogo e administracao dos dominios (categoria, meio de pagamento, cartao, tipo de operacao, conta sugerida). Nada e apagado: so desativado.</summary>
public class CatalogHandler
{
    private readonly ICatalogReadPort _read;
    private readonly ICatalogAdminRepository _catalog;
    private readonly IValidator<BillCategoryRequest> _categoryValidator;
    private readonly IValidator<PaymentMethodRequest> _methodValidator;
    private readonly IValidator<CardRequest> _cardValidator;
    private readonly IValidator<OperationTypeRequest> _typeValidator;
    private readonly IValidator<BillTemplateRequest> _templateValidator;

    public CatalogHandler(
        ICatalogReadPort read,
        ICatalogAdminRepository catalog,
        IValidator<BillCategoryRequest> categoryValidator,
        IValidator<PaymentMethodRequest> methodValidator,
        IValidator<CardRequest> cardValidator,
        IValidator<OperationTypeRequest> typeValidator,
        IValidator<BillTemplateRequest> templateValidator)
    {
        _read = read;
        _catalog = catalog;
        _categoryValidator = categoryValidator;
        _methodValidator = methodValidator;
        _cardValidator = cardValidator;
        _typeValidator = typeValidator;
        _templateValidator = templateValidator;
    }

    public async Task<Result<CatalogDto>> Get(CancellationToken ct)
    {
        return Result<CatalogDto>.Ok(await _read.GetAsync(ct));
    }

    public async Task<Result> CreateCategory(BillCategoryRequest request, CancellationToken ct)
    {
        return await Validate(_categoryValidator, request, ct)
            ?? await Insert<BillCategory>(request.Name, c => Apply(c, request), ct);
    }

    public async Task<Result> UpdateCategory(int id, BillCategoryRequest request, CancellationToken ct)
    {
        return await Validate(_categoryValidator, request, ct)
            ?? await Edit<BillCategory>(id, request.Name, c => Apply(c, request), ct);
    }

    public async Task<Result> CreatePaymentMethod(PaymentMethodRequest request, CancellationToken ct)
    {
        return await Validate(_methodValidator, request, ct) ?? await Insert<PaymentMethod>(request.Name, _ => { }, ct);
    }

    public async Task<Result> UpdatePaymentMethod(int id, PaymentMethodRequest request, CancellationToken ct)
    {
        return await Validate(_methodValidator, request, ct) ?? await Edit<PaymentMethod>(id, request.Name, _ => { }, ct);
    }

    public async Task<Result> CreateCard(CardRequest request, CancellationToken ct)
    {
        return await Validate(_cardValidator, request, ct) ?? await Insert<Card>(request.Name, _ => { }, ct);
    }

    public async Task<Result> UpdateCard(int id, CardRequest request, CancellationToken ct)
    {
        return await Validate(_cardValidator, request, ct) ?? await Edit<Card>(id, request.Name, _ => { }, ct);
    }

    public async Task<Result> CreateOperationType(OperationTypeRequest request, CancellationToken ct)
    {
        return await Validate(_typeValidator, request, ct) ?? await Insert<OperationType>(request.Name, _ => { }, ct);
    }

    public async Task<Result> UpdateOperationType(int id, OperationTypeRequest request, CancellationToken ct)
    {
        return await Validate(_typeValidator, request, ct) ?? await Edit<OperationType>(id, request.Name, _ => { }, ct);
    }

    public async Task<Result> CreateTemplate(BillTemplateRequest request, CancellationToken ct)
    {
        var invalid = await Validate(_templateValidator, request, ct);
        if (invalid is not null)
        {
            return invalid;
        }

        var category = await _catalog.GetAsync<BillCategory>(request.BillCategoryId, ct);
        if (category is null || !category.IsActive)
        {
            return Result.Fail(CatalogMessages.InvalidCategory);
        }

        return await Insert<BillTemplate>(request.Name, t => Apply(t, request), ct);
    }

    public async Task<Result> UpdateTemplate(int id, BillTemplateRequest request, CancellationToken ct)
    {
        var invalid = await Validate(_templateValidator, request, ct);
        if (invalid is not null)
        {
            return invalid;
        }

        var template = await _catalog.GetAsync<BillTemplate>(id, ct);
        if (template is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var category = await _catalog.GetAsync<BillCategory>(request.BillCategoryId, ct);
        if (category is null || (!category.IsActive && category.Id != template.BillCategoryId))
        {
            return Result.Fail(CatalogMessages.InvalidCategory);
        }

        return await Edit<BillTemplate>(id, request.Name, t => Apply(t, request), ct);
    }

    public async Task<Result> SetActive<T>(int id, SetActiveRequest request, CancellationToken ct)
        where T : class, ICatalogItem
    {
        var item = await _catalog.GetAsync<T>(id, ct);
        if (item is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        item.IsActive = request.IsActive;
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }

    private static void Apply(BillCategory category, BillCategoryRequest request)
    {
        category.SortOrder = request.SortOrder;
        category.IsInvestment = request.IsInvestment;
    }

    private static void Apply(BillTemplate template, BillTemplateRequest request)
    {
        template.BillCategoryId = request.BillCategoryId;
        template.DefaultAmount = request.DefaultAmount;
    }

    private static async Task<Result?> Validate<TRequest>(IValidator<TRequest> validator, TRequest request, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(request, ct);
        return validation.IsValid ? null : validation.ToErrorResult();
    }

    private async Task<Result> Insert<T>(string rawName, Action<T> fill, CancellationToken ct)
        where T : class, ICatalogItem, new()
    {
        var name = rawName.Trim();
        if (await _catalog.NameExistsAsync<T>(name, null, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        var item = new T { Id = await _catalog.NextIdAsync<T>(ct), Name = name, IsActive = true };
        fill(item);
        _catalog.Add(item);
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }

    private async Task<Result> Edit<T>(int id, string rawName, Action<T> fill, CancellationToken ct)
        where T : class, ICatalogItem
    {
        var item = await _catalog.GetAsync<T>(id, ct);
        if (item is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var name = rawName.Trim();
        if (await _catalog.NameExistsAsync<T>(name, id, ct))
        {
            return Result.Fail(CatalogMessages.DuplicateName);
        }

        item.Name = name;
        fill(item);
        await _catalog.SaveAsync(ct);
        return Result.Ok();
    }
}
