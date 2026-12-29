using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.Users;

public class GetCurrentUserHandler
{
    private readonly IUserRepository _users;

    public GetCurrentUserHandler(IUserRepository users)
    {
        _users = users;
    }

    public async Task<Result<AuthUserDto>> Handle(Guid userId, CancellationToken ct)
    {
        var user = await _users.GetByIdAsync(userId, ct);
        if (user is null || !user.Active)
        {
            return Result<AuthUserDto>.Fail(CommonMessages.NotFound);
        }

        return Result<AuthUserDto>.Ok(UserMapper.ToDto(user));
    }
}
