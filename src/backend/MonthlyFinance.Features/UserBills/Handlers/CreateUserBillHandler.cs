using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.MonthlyBills;

namespace MonthlyFinance.Features.UserBills;

public class CreateUserBillHandler
{
    private readonly IUserBillRepository _userBills;
    private readonly IMonthlyBillRepository _monthlyBills;
    private readonly ICatalogReadPort _catalog;
    private readonly IValidator<UserBillRequest> _validator;

    public CreateUserBillHandler(IUserBillRepository userBills, IMonthlyBillRepository monthlyBills, ICatalogReadPort catalog, IValidator<UserBillRequest> validator)
    {
        _userBills = userBills;
        _monthlyBills = monthlyBills;
        _catalog = catalog;
        _validator = validator;
    }

    public async Task<Result<UserBillDto>> Handle(Guid userId, UserBillRequest request, CancellationToken ct)
    {
        var validation = await _validator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult<UserBillDto>();
        }

        if (!(await _catalog.GetAsync(ct)).HasActiveCategory(request.BillCategoryId))
        {
            return Result<UserBillDto>.Fail(CatalogMessages.InvalidCategory);
        }

        var bill = new UserBill
        {
            Id = SequentialGuid.New(),
            UserId = userId,
            BillCategoryId = request.BillCategoryId,
            Name = request.Name.Trim(),
            DefaultAmount = request.DefaultAmount,
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            DueDay = request.DueDay,
            Institution = string.IsNullOrWhiteSpace(request.Institution) ? null : request.Institution.Trim(),
            RateText = string.IsNullOrWhiteSpace(request.RateText) ? null : request.RateText.Trim(),
            IsActive = true
        };
        _userBills.AddRange(new[] { bill });

        if (request.IncludeInCurrentMonth)
        {
            var latest = await _monthlyBills.LatestCompetenceAsync(userId, ct);
            if (latest is not null)
            {
                _monthlyBills.Add(OpenMonthHandler.NewBill(userId, bill.Id, latest.Value, bill.DefaultAmount));
            }
        }

        await _userBills.SaveAsync(ct);
        return Result<UserBillDto>.Ok(UserBillMapper.ToDto(bill));
    }
}
