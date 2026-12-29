using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.MonthlyBills;

namespace MonthlyFinance.Features.Incomes;

public class CreateIncomeHandler
{
    private readonly IIncomeRepository _incomes;
    private readonly MonthGuard _guard;
    private readonly IValidator<IncomeRequest> _validator;

    public CreateIncomeHandler(IIncomeRepository incomes, MonthGuard guard, IValidator<IncomeRequest> validator)
    {
        _incomes = incomes;
        _guard = guard;
        _validator = validator;
    }

    public async Task<Result> Handle(Guid userId, DateOnly competence, IncomeRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult();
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
}
