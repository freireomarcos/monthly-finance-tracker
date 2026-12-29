using FluentValidation;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.UserBills;

public class UserBillRequestValidator : AbstractValidator<UserBillRequest>
{
    public UserBillRequestValidator()
    {
        RuleFor(r => r.Name).NotEmpty().WithMessage("Informe o nome da conta.").MaximumLength(100).WithMessage("O nome deve ter até 100 caracteres.");
        RuleFor(r => r.BillCategoryId).GreaterThan(0).WithMessage("Informe a categoria.");
        RuleFor(r => r.DefaultAmount).GreaterThanOrEqualTo(0).WithMessage("O valor padrão não pode ser negativo.");
        RuleFor(r => r.Notes).MaximumLength(500).WithMessage("A observação deve ter até 500 caracteres.");
        RuleFor(r => r.Institution).MaximumLength(100).WithMessage("A instituição deve ter até 100 caracteres.");
        RuleFor(r => r.RateText).MaximumLength(50).WithMessage("O texto da taxa deve ter até 50 caracteres.");
        RuleFor(r => r.DueDay).InclusiveBetween(1, 31).When(r => r.DueDay.HasValue).WithMessage("O dia de vencimento deve estar entre 1 e 31.");
    }
}
