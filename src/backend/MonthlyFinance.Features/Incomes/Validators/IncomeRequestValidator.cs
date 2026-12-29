using FluentValidation;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Incomes;

public class IncomeRequestValidator : AbstractValidator<IncomeRequest>
{
    public IncomeRequestValidator()
    {
        RuleFor(r => r.Description).NotEmpty().WithMessage("Informe a descrição da receita.").MaximumLength(200).WithMessage("A descrição deve ter até 200 caracteres.");
        RuleFor(r => r.Amount).GreaterThan(0).WithMessage("O valor da receita deve ser maior que zero.");
    }
}
