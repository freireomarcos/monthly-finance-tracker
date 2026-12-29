namespace MonthlyFinance.Features.Auth;

public interface IRefreshTokenRepository
{
    Task<RefreshToken?> GetByHashAsync(string tokenHash, CancellationToken ct);

    Task AddAsync(RefreshToken token, CancellationToken ct);

    Task SaveAsync(CancellationToken ct);

    Task RevokeFamilyAsync(Guid familyId, DateTime at, CancellationToken ct);

    Task PurgeExpiredAsync(DateTime before, CancellationToken ct);
}
