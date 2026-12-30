using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.MonthlyBills;

namespace MonthlyFinance.Features.Incomes;

/// <summary>Receitas do mes. So o ultimo mes e editavel.</summary>
public class IncomesHandler
{
    private readonly IIncomeRepository _incomes;
    private readonly MonthGuard _guard;
    private readonly IValidator<IncomeRequest> _validator;

    public IncomesHandler(IIncomeRepository incomes, MonthGuard guard, IValidator<IncomeRequest> validator)
    {
        _incomes = incomes;
        _guard = guard;
        _validator = validator;
    }

    public async Task<Result> Create(Guid userId, DateOnly competence, IncomeRequest request, CancellationToken ct)
    {
        var invalid = await _validator.CheckAsync(request, ct);
        if (invalid is not null)
        {
            return invalid;
        }

        var editable = await _guard.EnsureEditableAsync(userId, competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        _incomes.Add(Income.Create(userId, competence, request.Description, request.Amount));
        await _incomes.SaveAsync(ct);
        return Result.Ok();
    }

    public async Task<Result> Update(Guid userId, Guid id, IncomeRequest request, CancellationToken ct)
    {
        var invalid = await _validator.CheckAsync(request, ct);
        if (invalid is not null)
        {
            return invalid;
        }

        var income = await _incomes.GetAsync(userId, id, ct);
        if (income is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, income.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        income.Description = request.Description.Trim();
        income.Amount = request.Amount;
        await _incomes.SaveAsync(ct);
        return Result.Ok();
    }

    public async Task<Result> Remove(Guid userId, Guid id, CancellationToken ct)
    {
        var income = await _incomes.GetAsync(userId, id, ct);
        if (income is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, income.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        _incomes.Remove(income);
        await _incomes.SaveAsync(ct);
        return Result.Ok();
    }
}
