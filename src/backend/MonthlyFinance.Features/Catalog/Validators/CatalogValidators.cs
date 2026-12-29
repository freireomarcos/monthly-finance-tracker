using FluentValidation;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Catalog;

public class BillCategoryRequestValidator : AbstractValidator<BillCategoryRequest>
{
    public BillCategoryRequestValidator()
    {
        RuleFor(r => r.Name).NotEmpty().WithMessage("Informe o nome da categoria.").MaximumLength(100).WithMessage("O nome deve ter até 100 caracteres.");
        RuleFor(r => r.SortOrder).InclusiveBetween(0, 1000).WithMessage("A ordem deve estar entre 0 e 1000.");
    }
}

public class PaymentMethodRequestValidator : AbstractValidator<PaymentMethodRequest>
{
    public PaymentMethodRequestValidator()
    {
        RuleFor(r => r.Name).NotEmpty().WithMessage("Informe o nome do meio de pagamento.").MaximumLength(100).WithMessage("O nome deve ter até 100 caracteres.");
    }
}

public class CardRequestValidator : AbstractValidator<CardRequest>
{
    public CardRequestValidator()
    {
        RuleFor(r => r.Name).NotEmpty().WithMessage("Informe o nome do cartão.").MaximumLength(100).WithMessage("O nome deve ter até 100 caracteres.");
    }
}

public class OperationTypeRequestValidator : AbstractValidator<OperationTypeRequest>
{
    public OperationTypeRequestValidator()
    {
        RuleFor(r => r.Name).NotEmpty().WithMessage("Informe o nome do tipo de operação.").MaximumLength(100).WithMessage("O nome deve ter até 100 caracteres.");
    }
}

public class BillTemplateRequestValidator : AbstractValidator<BillTemplateRequest>
{
    public BillTemplateRequestValidator()
    {
        RuleFor(r => r.Name).NotEmpty().WithMessage("Informe o nome da conta sugerida.").MaximumLength(100).WithMessage("O nome deve ter até 100 caracteres.");
        RuleFor(r => r.BillCategoryId).GreaterThan(0).WithMessage("Informe a categoria.");
        RuleFor(r => r.DefaultAmount).GreaterThanOrEqualTo(0).WithMessage("O valor padrão não pode ser negativo.");
    }
}
