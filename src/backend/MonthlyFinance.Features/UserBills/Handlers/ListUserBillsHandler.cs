using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.UserBills;

public class ListUserBillsHandler
{
    private readonly IUserBillRepository _bills;

    public ListUserBillsHandler(IUserBillRepository bills)
    {
        _bills = bills;
    }

    public async Task<Result<IReadOnlyList<UserBillDto>>> Handle(Guid userId, CancellationToken ct)
    {
        var bills = await _bills.ListAsync(userId, ct);
        return Result<IReadOnlyList<UserBillDto>>.Ok(bills.Select(UserBillMapper.ToDto).ToList());
    }
}
