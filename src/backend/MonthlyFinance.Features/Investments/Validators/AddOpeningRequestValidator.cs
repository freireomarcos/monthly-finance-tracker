using FluentValidation;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Investments;

public class AddOpeningRequestValidator : AbstractValidator<AddOpeningRequest>
{
    public AddOpeningRequestValidator()
    {
        RuleFor(r => r.Name).NotEmpty().WithMessage("Informe o nome do investimento.").MaximumLength(100).WithMessage("O nome deve ter até 100 caracteres.");
        RuleFor(r => r.Institution).MaximumLength(100).WithMessage("A instituição deve ter até 100 caracteres.");
        RuleFor(r => r.RateText).MaximumLength(50).WithMessage("A taxa deve ter até 50 caracteres.");
        RuleFor(r => r.Amount).GreaterThan(0).WithMessage("O saldo inicial deve ser maior que zero.");
        RuleFor(r => r.Date).NotEqual(default(DateOnly)).WithMessage("Informe a data do saldo.");
        RuleFor(r => r.Notes).MaximumLength(500).WithMessage("A observação deve ter até 500 caracteres.");
    }
}
