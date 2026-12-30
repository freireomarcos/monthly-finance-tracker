using FluentValidation;
using Microsoft.Extensions.Logging;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Rules;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.Incomes;
using MonthlyFinance.Features.UserBills;

namespace MonthlyFinance.Features.MonthlyBills;

/// <summary>Controle mensal: abrir o mes, contas do mes, pagamentos e resgates. So o ultimo mes e editavel; pagamentos valem em qualquer mes.</summary>
public class MonthlyBillsHandler
{
    public const string NoActiveBillsMessage = "Cadastre ao menos uma conta ativa antes de abrir o mês.";
    public const string NothingToCloneMessage = "O mês anterior não tem contas ativas para copiar.";
    public const string InactiveMessage = "Ative a conta antes de incluí-la no mês.";
    public const string DuplicateMessage = "Esta conta já está neste mês.";
    public const string HasPaymentsMessage = "Não é possível remover do mês uma conta com pagamentos ou resgates.";
    public const string AlreadySettledMessage = "Esta conta já está quitada. Desfaça o pagamento para registrar outro.";
    public const string NotInvestmentMessage = "O resgate só vale para contas de investimento.";
    public const string ExceedsInvestedMessage = "O resgate não pode ser maior que o total investido nesta aplicação.";

    private readonly IMonthlyBillRepository _bills;
    private readonly IMonthReader _reader;
    private readonly IUserBillRepository _userBills;
    private readonly IIncomeRepository _incomes;
    private readonly ICatalogReadPort _catalog;
    private readonly MonthGuard _guard;
    private readonly TimeProvider _time;
    private readonly ILogger<MonthlyBillsHandler> _logger;
    private readonly IValidator<AddMonthlyBillRequest> _addValidator;
    private readonly IValidator<AddOneOffBillRequest> _oneOffValidator;
    private readonly IValidator<UpdateMonthlyBillRequest> _updateValidator;
    private readonly IValidator<RegisterPaymentRequest> _paymentValidator;
    private readonly IValidator<RegisterWithdrawalRequest> _withdrawalValidator;

    public MonthlyBillsHandler(
        IMonthlyBillRepository bills,
        IMonthReader reader,
        IUserBillRepository userBills,
        IIncomeRepository incomes,
        ICatalogReadPort catalog,
        MonthGuard guard,
        TimeProvider time,
        ILogger<MonthlyBillsHandler> logger,
        IValidator<AddMonthlyBillRequest> addValidator,
        IValidator<AddOneOffBillRequest> oneOffValidator,
        IValidator<UpdateMonthlyBillRequest> updateValidator,
        IValidator<RegisterPaymentRequest> paymentValidator,
        IValidator<RegisterWithdrawalRequest> withdrawalValidator)
    {
        _bills = bills;
        _reader = reader;
        _userBills = userBills;
        _incomes = incomes;
        _catalog = catalog;
        _guard = guard;
        _time = time;
        _logger = logger;
        _addValidator = addValidator;
        _oneOffValidator = oneOffValidator;
        _updateValidator = updateValidator;
        _paymentValidator = paymentValidator;
        _withdrawalValidator = withdrawalValidator;
    }

    public async Task<Result<IReadOnlyList<MonthSummaryDto>>> List(Guid userId, CancellationToken ct)
    {
        return Result<IReadOnlyList<MonthSummaryDto>>.Ok(await _reader.ListAsync(userId, ct));
    }

    public async Task<Result<MonthDetailDto>> Get(Guid userId, DateOnly competence, CancellationToken ct)
    {
        var latest = await _bills.LatestCompetenceAsync(userId, ct);
        var detail = await _reader.GetAsync(userId, competence, latest, ct);
        return detail is null
            ? Result<MonthDetailDto>.Fail(CommonMessages.NotFound)
            : Result<MonthDetailDto>.Ok(detail);
    }

    /// <summary>Sem mes: cria o mes corrente das contas ativas. Com mes: clona o ultimo (previsto atual, contas ativas e receitas; sem pagamentos).</summary>
    public async Task<Result<DateOnly>> Open(Guid userId, CancellationToken ct)
    {
        var latest = await _bills.LatestCompetenceAsync(userId, ct);
        return latest is null ? await OpenFirst(userId, ct) : await CloneLatest(userId, latest.Value, ct);
    }

    public async Task<Result> AddBill(Guid userId, DateOnly competence, AddMonthlyBillRequest request, CancellationToken ct)
    {
        var invalid = await _addValidator.CheckAsync(request, ct);
        if (invalid is not null)
        {
            return invalid;
        }

        var editable = await _guard.EnsureEditableAsync(userId, competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        var userBill = await _userBills.GetAsync(userId, request.UserBillId, ct);
        if (userBill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        if (!userBill.IsActive)
        {
            return Result.Fail(InactiveMessage);
        }

        if (await _bills.HasUserBillAsync(userBill.Id, competence, ct))
        {
            return Result.Fail(DuplicateMessage);
        }

        _bills.Add(MonthlyBill.Create(userId, userBill.Id, competence, request.PlannedAmount));
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }

    /// <summary>Conta so deste mes: uma conta oculta (inativa) que nao e clonada nos meses seguintes.</summary>
    public async Task<Result> AddOneOffBill(Guid userId, DateOnly competence, AddOneOffBillRequest request, CancellationToken ct)
    {
        var invalid = await _oneOffValidator.CheckAsync(request, ct);
        if (invalid is not null)
        {
            return invalid;
        }

        if (!(await _catalog.GetAsync(ct)).HasActiveCategory(request.BillCategoryId))
        {
            return Result.Fail(CatalogMessages.InvalidCategory);
        }

        var editable = await _guard.EnsureEditableAsync(userId, competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        var userBill = new UserBill
        {
            Id = SequentialGuid.New(),
            UserId = userId,
            BillCategoryId = request.BillCategoryId,
            Name = request.Name.Trim(),
            DefaultAmount = request.PlannedAmount,
            Notes = request.Notes.TrimOrNull(),
            DueDay = request.DueDay,
            IsActive = false,
            IsOneOff = true
        };
        _userBills.AddRange(new[] { userBill });
        _bills.Add(MonthlyBill.Create(userId, userBill.Id, competence, request.PlannedAmount));
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }

    public async Task<Result> UpdateBill(Guid userId, Guid id, UpdateMonthlyBillRequest request, CancellationToken ct)
    {
        var invalid = await _updateValidator.CheckAsync(request, ct);
        if (invalid is not null)
        {
            return invalid;
        }

        var bill = await _bills.GetAsync(userId, id, ct);
        if (bill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, bill.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        bill.PlannedAmount = request.PlannedAmount;
        bill.Notes = request.Notes.TrimOrNull();
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }

    public async Task<Result> RemoveBill(Guid userId, Guid id, CancellationToken ct)
    {
        var bill = await _bills.GetAsync(userId, id, ct);
        if (bill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, bill.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        if (bill.Payments.Count > 0 || bill.Withdrawals.Count > 0)
        {
            return Result.Fail(HasPaymentsMessage);
        }

        _bills.Remove(bill);
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }

    /// <summary>Pagamento vale em qualquer mes. Conta quitada nao aceita outro (desfaca o pagamento); aporte de investimento nao tem essa trava.</summary>
    public async Task<Result> RegisterPayment(Guid userId, Guid monthlyBillId, RegisterPaymentRequest request, CancellationToken ct)
    {
        var invalid = await _paymentValidator.CheckAsync(request, ct);
        if (invalid is not null)
        {
            return invalid;
        }

        var catalog = await _catalog.GetAsync(ct);
        if (!catalog.HasActivePaymentMethod(request.PaymentMethodId))
        {
            return Result.Fail(CatalogMessages.InvalidPaymentMethod);
        }

        var bill = await _bills.GetAsync(userId, monthlyBillId, ct);
        if (bill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var isInvestment = catalog.Categories.Any(c => c.Id == bill.UserBill!.BillCategoryId && c.IsInvestment);
        var paid = bill.PaidAmount();
        if (!isInvestment && paid > 0m && paid >= bill.PlannedAmount)
        {
            return Result.Fail(AlreadySettledMessage);
        }

        _bills.AddPayment(new Payment
        {
            Id = SequentialGuid.New(),
            MonthlyBillId = bill.Id,
            Amount = request.Amount,
            PaidAt = request.PaidAt,
            PaymentMethodId = request.PaymentMethodId,
            Notes = request.Notes.TrimOrNull()
        });
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }

    public async Task<Result> RemovePayment(Guid userId, Guid paymentId, CancellationToken ct)
    {
        var payment = await _bills.GetPaymentAsync(userId, paymentId, ct);
        if (payment is null || await _bills.GetAsync(userId, payment.MonthlyBillId, ct) is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        _bills.RemovePayment(payment);
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }

    /// <summary>Resgate: so no ultimo mes, so em conta de investimento e nunca acima do total investido da aplicacao.</summary>
    public async Task<Result> RegisterWithdrawal(Guid userId, Guid monthlyBillId, RegisterWithdrawalRequest request, CancellationToken ct)
    {
        var invalid = await _withdrawalValidator.CheckAsync(request, ct);
        if (invalid is not null)
        {
            return invalid;
        }

        var bill = await _bills.GetAsync(userId, monthlyBillId, ct);
        if (bill is null || bill.UserBill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, bill.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        var categories = (await _catalog.GetAsync(ct)).Categories;
        if (!categories.Any(c => c.Id == bill.UserBill.BillCategoryId && c.IsInvestment))
        {
            return Result.Fail(NotInvestmentMessage);
        }

        if (request.Amount > await _bills.TotalInvestedAsync(userId, bill.UserBillId, ct))
        {
            return Result.Fail(ExceedsInvestedMessage);
        }

        _bills.AddWithdrawal(new Withdrawal
        {
            Id = SequentialGuid.New(),
            MonthlyBillId = bill.Id,
            Amount = request.Amount,
            Date = request.Date,
            Notes = request.Notes.TrimOrNull()
        });
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }

    public async Task<Result> RemoveWithdrawal(Guid userId, Guid withdrawalId, CancellationToken ct)
    {
        var withdrawal = await _bills.GetWithdrawalAsync(userId, withdrawalId, ct);
        var bill = withdrawal is null ? null : await _bills.GetAsync(userId, withdrawal.MonthlyBillId, ct);
        if (withdrawal is null || bill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        var editable = await _guard.EnsureEditableAsync(userId, bill.Competence, ct);
        if (editable.IsFailure)
        {
            return editable;
        }

        _bills.RemoveWithdrawal(withdrawal);
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }

    private async Task<Result<DateOnly>> OpenFirst(Guid userId, CancellationToken ct)
    {
        var target = CompetenceRules.Of(DateOnly.FromDateTime(_time.GetLocalNow().DateTime));
        var active = await _userBills.ListActiveAsync(userId, ct);
        if (active.Count == 0)
        {
            return Result<DateOnly>.Fail(NoActiveBillsMessage);
        }

        _bills.AddRange(active.Select(b => MonthlyBill.Create(userId, b.Id, target, b.DefaultAmount)));
        await _bills.SaveAsync(ct);
        _logger.LogInformation("Primeiro mes aberto com {Quantidade} contas", active.Count);
        return Result<DateOnly>.Ok(target);
    }

    private async Task<Result<DateOnly>> CloneLatest(Guid userId, DateOnly latest, CancellationToken ct)
    {
        var target = CompetenceRules.Next(latest);
        if (await _bills.ExistsAsync(userId, target, ct))
        {
            return Result<DateOnly>.Fail(CompetenceRules.AlreadyOpenMessage);
        }

        var source = (await _bills.ListWithBillAsync(userId, latest, ct)).Where(b => b.UserBill!.IsActive).ToList();
        if (source.Count == 0)
        {
            return Result<DateOnly>.Fail(NothingToCloneMessage);
        }

        _bills.AddRange(source.Select(b => MonthlyBill.Create(userId, b.UserBillId, target, b.PlannedAmount)));
        var incomes = await _incomes.ListAsync(userId, latest, ct);
        _incomes.AddRange(incomes.Select(i => Income.Create(userId, target, i.Description, i.Amount)));
        await _bills.SaveAsync(ct);
        _logger.LogInformation("Mes clonado com {Quantidade} contas e {Receitas} receitas", source.Count, incomes.Count);
        return Result<DateOnly>.Ok(target);
    }
}
