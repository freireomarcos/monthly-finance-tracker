using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.MonthlyBills;

namespace MonthlyFinance.Features.Incomes;

public class UpdateIncomeHandler
{
    private readonly IIncomeRepository _incomes;
    private readonly MonthGuard _guard;
    private readonly IValidator<IncomeRequest> _validator;

    public UpdateIncomeHandler(IIncomeRepository incomes, MonthGuard guard, IValidator<IncomeRequest> validator)
    {
        _incomes = incomes;
        _guard = guard;
        _validator = validator;
    }

    public async Task<Result> Handle(Guid userId, Guid id, IncomeRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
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
}
