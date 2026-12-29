using FluentValidation;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.MonthlyBills;

public class AddMonthlyBillRequestValidator : AbstractValidator<AddMonthlyBillRequest>
{
    public AddMonthlyBillRequestValidator()
    {
        RuleFor(r => r.UserBillId).NotEmpty().WithMessage("Informe a conta.");
        RuleFor(r => r.PlannedAmount).GreaterThanOrEqualTo(0).WithMessage("O valor previsto não pode ser negativo.");
    }
}

public class UpdateMonthlyBillRequestValidator : AbstractValidator<UpdateMonthlyBillRequest>
{
    public UpdateMonthlyBillRequestValidator()
    {
        RuleFor(r => r.PlannedAmount).GreaterThanOrEqualTo(0).WithMessage("O valor previsto não pode ser negativo.");
        RuleFor(r => r.Notes).MaximumLength(500).WithMessage("A observação deve ter até 500 caracteres.");
    }
}

public class RegisterWithdrawalRequestValidator : AbstractValidator<RegisterWithdrawalRequest>
{
    public RegisterWithdrawalRequestValidator()
    {
        RuleFor(r => r.Amount).GreaterThan(0).WithMessage("O valor do resgate deve ser maior que zero.");
        RuleFor(r => r.Date).NotEqual(default(DateOnly)).WithMessage("Informe a data do resgate.");
        RuleFor(r => r.Notes).MaximumLength(500).WithMessage("A observação deve ter até 500 caracteres.");
    }
}

public class RegisterPaymentRequestValidator : AbstractValidator<RegisterPaymentRequest>
{
    public RegisterPaymentRequestValidator()
    {
        RuleFor(r => r.Amount).GreaterThan(0).WithMessage("O valor do pagamento deve ser maior que zero.");
        RuleFor(r => r.PaidAt).NotEqual(default(DateOnly)).WithMessage("Informe a data do pagamento.");
        RuleFor(r => r.PaymentMethodId).GreaterThan(0).WithMessage("Informe o meio de pagamento.");
        RuleFor(r => r.Notes).MaximumLength(500).WithMessage("A observação deve ter até 500 caracteres.");
    }
}
