using MonthlyFinance.Contracts.Enums;
using MonthlyFinance.Features.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MonthlyFinance.Features.Users;

public class UserRepository : EfRepository<User>, IUserRepository
{
    public UserRepository(MonthlyFinanceDbContext db) : base(db, db.Users)
    {
    }

    public async Task<User?> GetByIdAsync(Guid id, CancellationToken ct)
    {
        return await Db.Users.Include(u => u.Roles).FirstOrDefaultAsync(u => u.Id == id, ct);
    }

    public async Task<User?> GetByEmailAsync(string email, CancellationToken ct)
    {
        return await Db.Users.Include(u => u.Roles).FirstOrDefaultAsync(u => u.Email == email, ct);
    }

    public async Task<bool> AnyWithRoleAsync(UserRoleType role, CancellationToken ct)
    {
        return await Db.Set<UserRole>().AnyAsync(r => r.Role == role, ct);
    }

    public async Task SaveAsync(CancellationToken ct)
    {
        await Db.SaveChangesAsync(ct);
    }
}
