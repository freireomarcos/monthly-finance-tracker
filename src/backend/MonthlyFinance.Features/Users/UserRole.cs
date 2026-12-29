using MonthlyFinance.Contracts.Enums;

namespace MonthlyFinance.Features.Users;

public class UserRole
{
    public Guid UserId { get; set; }
    public UserRoleType Role { get; set; }
}

public class RoleLookup
{
    public UserRoleType Id { get; set; }
    public string Name { get; set; } = string.Empty;
}
