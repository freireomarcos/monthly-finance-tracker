using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Rules;
using MonthlyFinance.Features.Incomes;
using MonthlyFinance.Features.UserBills;
using Microsoft.Extensions.Logging;

namespace MonthlyFinance.Features.MonthlyBills;

public class OpenMonthHandler
{
    public const string NoActiveBillsMessage = "Cadastre ao menos uma conta ativa antes de abrir o mês.";
    public const string NothingToCloneMessage = "O mês anterior não tem contas ativas para copiar.";

    private readonly IMonthlyBillRepository _bills;
    private readonly IUserBillRepository _userBills;
    private readonly IIncomeRepository _incomes;
    private readonly TimeProvider _time;
    private readonly ILogger<OpenMonthHandler> _logger;

    public OpenMonthHandler(
        IMonthlyBillRepository bills,
        IUserBillRepository userBills,
        IIncomeRepository incomes,
        TimeProvider time,
        ILogger<OpenMonthHandler> logger)
    {
        _bills = bills;
        _userBills = userBills;
        _incomes = incomes;
        _time = time;
        _logger = logger;
    }

    public async Task<Result<DateOnly>> Handle(Guid userId, CancellationToken ct)
    {
        var latest = await _bills.LatestCompetenceAsync(userId, ct);
        return latest is null
            ? await OpenFirstAsync(userId, ct)
            : await CloneAsync(userId, latest.Value, ct);
    }

    private async Task<Result<DateOnly>> OpenFirstAsync(Guid userId, CancellationToken ct)
    {
        var target = CompetenceRules.Of(DateOnly.FromDateTime(_time.GetLocalNow().DateTime));
        var active = await _userBills.ListActiveAsync(userId, ct);
        if (active.Count == 0)
        {
            return Result<DateOnly>.Fail(NoActiveBillsMessage);
        }

        _bills.AddRange(active.Select(b => NewBill(userId, b.Id, target, b.DefaultAmount)));
        await _bills.SaveAsync(ct);
        _logger.LogInformation("Primeiro mes aberto com {Quantidade} contas", active.Count);
        return Result<DateOnly>.Ok(target);
    }

    private async Task<Result<DateOnly>> CloneAsync(Guid userId, DateOnly latest, CancellationToken ct)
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

        _bills.AddRange(source.Select(b => NewBill(userId, b.UserBillId, target, b.PlannedAmount)));
        var incomes = await _incomes.ListAsync(userId, latest, ct);
        _incomes.AddRange(incomes.Select(i => Income.Create(userId, target, i.Description, i.Amount)));
        await _bills.SaveAsync(ct);
        _logger.LogInformation("Mes clonado com {Quantidade} contas e {Receitas} receitas", source.Count, incomes.Count);
        return Result<DateOnly>.Ok(target);
    }

    internal static MonthlyBill NewBill(Guid userId, Guid userBillId, DateOnly competence, decimal planned)
    {
        return new MonthlyBill { Id = SequentialGuid.New(), UserId = userId, UserBillId = userBillId, Competence = competence, PlannedAmount = planned };
    }
}
