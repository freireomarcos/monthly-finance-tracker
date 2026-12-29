using MonthlyFinance.Contracts.Enums;

namespace MonthlyFinance.Contracts.Rules;

public static class AppRoles
{
    public const string User = nameof(UserRoleType.User);
    public const string Administrator = nameof(UserRoleType.Administrator);

    public static IReadOnlyList<UserRoleType> NewUser { get; } = new[] { UserRoleType.User };

    public static IReadOnlyList<UserRoleType> FirstAdministrator { get; } = new[] { UserRoleType.User, UserRoleType.Administrator };
}
