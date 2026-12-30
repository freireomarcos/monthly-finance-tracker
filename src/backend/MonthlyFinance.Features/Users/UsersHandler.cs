using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.Users;

public class UsersHandler
{
    private readonly IUserRepository _users;

    public UsersHandler(IUserRepository users)
    {
        _users = users;
    }

    public async Task<Result<AuthUserDto>> GetCurrent(Guid userId, CancellationToken ct)
    {
        var user = await _users.GetByIdAsync(userId, ct);
        if (user is null || !user.Active)
        {
            return Result<AuthUserDto>.Fail(CommonMessages.NotFound);
        }

        return Result<AuthUserDto>.Ok(UserMapper.ToDto(user));
    }
}
