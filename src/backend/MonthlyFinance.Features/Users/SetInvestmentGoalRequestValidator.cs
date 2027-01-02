using FluentValidation;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Users;

public class SetInvestmentGoalRequestValidator : AbstractValidator<SetInvestmentGoalRequest>
{
    public SetInvestmentGoalRequestValidator()
    {
        RuleFor(r => r.MonthlyGoal).GreaterThanOrEqualTo(0).WithMessage("A meta de aporte não pode ser negativa.");
        RuleFor(r => r.MonthlyGoal).LessThanOrEqualTo(10_000_000).WithMessage("A meta de aporte é alta demais.");
    }
}
