using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.MonthlyBills;

namespace MonthlyFinance.Features.UserBills;

/// <summary>Contas recorrentes do usuario. Nunca sao excluidas: so desativadas.</summary>
public class UserBillsHandler
{
    public const string EmptySelectionMessage = "Escolha ao menos uma conta.";
    public const string AlreadyLinkedMessage = "Alguma das contas escolhidas já foi adicionada.";

    private readonly IUserBillRepository _userBills;
    private readonly IMonthlyBillRepository _monthlyBills;
    private readonly ICatalogReadPort _catalog;
    private readonly IValidator<UserBillRequest> _validator;

    public UserBillsHandler(IUserBillRepository userBills, IMonthlyBillRepository monthlyBills, ICatalogReadPort catalog, IValidator<UserBillRequest> validator)
    {
        _userBills = userBills;
        _monthlyBills = monthlyBills;
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result<IReadOnlyList<UserBillDto>>> List(Guid userId, CancellationToken ct)
    {
        var bills = await _userBills.ListAsync(userId, ct);
        return Result<IReadOnlyList<UserBillDto>>.Ok(bills.Select(UserBillMapper.ToDto).ToList());
    }

    public async Task<Result<UserBillDto>> Create(Guid userId, UserBillRequest request, CancellationToken ct)
    {
        var invalid = await _validator.CheckAsync(request, ct);
        if (invalid is not null)
        {
            return Result<UserBillDto>.Fail(invalid.Errors.ToArray());
        }

        if (!(await _catalog.GetAsync(ct)).HasActiveCategory(request.BillCategoryId))
        {
            return Result<UserBillDto>.Fail(CatalogMessages.InvalidCategory);
        }

        var bill = new UserBill { Id = SequentialGuid.New(), UserId = userId, IsActive = true };
        Apply(bill, request);
        _userBills.AddRange(new[] { bill });
        if (request.IncludeInCurrentMonth)
        {
            await IncludeInLatestMonth(userId, new[] { bill }, ct);
        }

        await _userBills.SaveAsync(ct);
        return Result<UserBillDto>.Ok(UserBillMapper.ToDto(bill));
    }

    public async Task<Result> Update(Guid userId, Guid id, UserBillRequest request, CancellationToken ct)
    {
        var invalid = await _validator.CheckAsync(request, ct);
        if (invalid is not null)
        {
            return invalid;
        }

        var bill = await _userBills.GetAsync(userId, id, ct);
        if (bill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        if (request.BillCategoryId != bill.BillCategoryId && !(await _catalog.GetAsync(ct)).HasActiveCategory(request.BillCategoryId))
        {
            return Result.Fail(CatalogMessages.InvalidCategory);
        }

        Apply(bill, request);
        await _userBills.SaveAsync(ct);
        return Result.Ok();
    }

    public async Task<Result> SetActive(Guid userId, Guid id, SetActiveRequest request, CancellationToken ct)
    {
        var bill = await _userBills.GetAsync(userId, id, ct);
        if (bill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        bill.IsActive = request.IsActive;
        await _userBills.SaveAsync(ct);
        return Result.Ok();
    }

    public async Task<Result<IReadOnlyList<UserBillDto>>> AddFromTemplates(Guid userId, AddFromTemplatesRequest request, CancellationToken ct)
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
            await IncludeInLatestMonth(userId, bills, ct);
        }

        await _userBills.SaveAsync(ct);
        return Result<IReadOnlyList<UserBillDto>>.Ok(bills.Select(UserBillMapper.ToDto).ToList());
    }

    private async Task IncludeInLatestMonth(Guid userId, IEnumerable<UserBill> bills, CancellationToken ct)
    {
        var latest = await _monthlyBills.LatestCompetenceAsync(userId, ct);
        if (latest is not null)
        {
            _monthlyBills.AddRange(bills.Select(b => MonthlyBill.Create(userId, b.Id, latest.Value, b.DefaultAmount)));
        }
    }

    private static void Apply(UserBill bill, UserBillRequest request)
    {
        bill.Name = request.Name.Trim();
        bill.BillCategoryId = request.BillCategoryId;
        bill.DefaultAmount = request.DefaultAmount;
        bill.Notes = request.Notes.TrimOrNull();
        bill.DueDay = request.DueDay;
        bill.Institution = request.Institution.TrimOrNull();
        bill.RateText = request.RateText.TrimOrNull();
    }
}
