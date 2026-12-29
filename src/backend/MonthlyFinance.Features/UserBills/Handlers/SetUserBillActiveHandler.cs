using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.UserBills;

public class SetUserBillActiveHandler
{
    private readonly IUserBillRepository _bills;

    public SetUserBillActiveHandler(IUserBillRepository bills)
    {
        _bills = bills;
    }

    public async Task<Result> Handle(Guid userId, Guid id, SetActiveRequest request, CancellationToken ct)
    {
        var bill = await _bills.GetAsync(userId, id, ct);
        if (bill is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        bill.IsActive = request.IsActive;
        await _bills.SaveAsync(ct);
        return Result.Ok();
    }
}
