using MonthlyFinance.Features.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MonthlyFinance.Features.Auth;

public class RefreshTokenRepository : EfRepository<RefreshToken>, IRefreshTokenRepository
{
    private readonly MonthlyFinanceDbContext _db;

    public RefreshTokenRepository(MonthlyFinanceDbContext db) : base(db, db.RefreshTokens)
    {
        _db = db;
    }

    public async Task<RefreshToken?> GetByHashAsync(string tokenHash, CancellationToken ct)
    {
        return await _db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == tokenHash, ct);
    }

    public async Task SaveAsync(CancellationToken ct)
    {
        await _db.SaveChangesAsync(ct);
    }

    public async Task RevokeFamilyAsync(Guid familyId, DateTime at, CancellationToken ct)
    {
        await _db.RefreshTokens
            .Where(t => t.FamilyId == familyId && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, at), ct);
    }

    public async Task PurgeExpiredAsync(DateTime before, CancellationToken ct)
    {
        await _db.RefreshTokens.Where(t => t.ExpiresAt < before).ExecuteDeleteAsync(ct);
    }
}
