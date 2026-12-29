using MonthlyFinance.Contracts.Enums;

namespace MonthlyFinance.Features.Users;

public interface IUserRepository
{
    Task<User?> GetByIdAsync(Guid id, CancellationToken ct);

    Task<User?> GetByEmailAsync(string email, CancellationToken ct);

    Task<bool> AnyWithRoleAsync(UserRoleType role, CancellationToken ct);

    Task AddAsync(User user, CancellationToken ct);

    Task SaveAsync(CancellationToken ct);
}
