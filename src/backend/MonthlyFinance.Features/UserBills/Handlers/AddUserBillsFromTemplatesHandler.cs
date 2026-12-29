using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.MonthlyBills;

namespace MonthlyFinance.Features.UserBills;

public class AddUserBillsFromTemplatesHandler
{
    public const string EmptySelectionMessage = "Escolha ao menos uma conta.";
    public const string AlreadyLinkedMessage = "Alguma das contas escolhidas já foi adicionada.";

    private readonly IUserBillRepository _userBills;
    private readonly IMonthlyBillRepository _monthlyBills;
    private readonly ICatalogReadPort _catalog;

    public AddUserBillsFromTemplatesHandler(IUserBillRepository userBills, IMonthlyBillRepository monthlyBills, ICatalogReadPort catalog)
    {
        _userBills = userBills;
        _monthlyBills = monthlyBills;
        _catalog = catalog;
    }

    public async Task<Result<IReadOnlyList<UserBillDto>>> Handle(Guid userId, AddFromTemplatesRequest request, CancellationToken ct)
    {
        var ids = request.TemplateIds.Distinct().ToList();
        if (ids.Count == 0)
        {
            return Result<IReadOnlyList<UserBillDto>>.Fail(EmptySelectionMessage);
        }

        var catalog = await _catalog.GetAsync(ct);
        var templates = catalog.Templates.Where(t => t.IsActive && ids.Contains(t.Id)).ToList();
        if (templates.Count != ids.Count)
        {
            return Result<IReadOnlyList<UserBillDto>>.Fail(CommonMessages.NotFound);
        }

        var linked = await _userBills.LinkedTemplateIdsAsync(userId, ct);
        if (templates.Any(t => linked.Contains(t.Id)))
        {
            return Result<IReadOnlyList<UserBillDto>>.Fail(AlreadyLinkedMessage);
        }

        var bills = templates.Select(t => new UserBill
        {
            Id = SequentialGuid.New(),
            UserId = userId,
            BillTemplateId = t.Id,
            BillCategoryId = t.BillCategoryId,
            Name = t.Name,
            DefaultAmount = t.DefaultAmount,
            IsActive = true
        }).ToList();
        _userBills.AddRange(bills);

        if (request.IncludeInCurrentMonth)
        {
            var latest = await _monthlyBills.LatestCompetenceAsync(userId, ct);
            if (latest is not null)
            {
                _monthlyBills.AddRange(bills.Select(b => OpenMonthHandler.NewBill(userId, b.Id, latest.Value, b.DefaultAmount)));
            }
        }

        await _userBills.SaveAsync(ct);
        return Result<IReadOnlyList<UserBillDto>>.Ok(bills.Select(UserBillMapper.ToDto).ToList());
    }
}
