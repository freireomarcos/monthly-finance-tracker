using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Users;

public static class UserMapper
{
    public static AuthUserDto ToDto(User user)
    {
        var roles = user.Roles.Select(r => r.Role.ToString()).OrderBy(r => r).ToList();
        return new AuthUserDto(user.Id, user.Email, user.Name, roles);
    }
}
