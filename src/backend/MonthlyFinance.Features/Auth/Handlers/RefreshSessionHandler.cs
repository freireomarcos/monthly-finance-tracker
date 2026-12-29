using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Features.Users;
using Microsoft.Extensions.Logging;

namespace MonthlyFinance.Features.Auth;

public class RefreshSessionHandler
{
    private readonly IRefreshTokenRepository _tokens;
    private readonly IUserRepository _users;
    private readonly IAccessTokenIssuerPort _issuer;
    private readonly AuthSessionFactory _factory;
    private readonly ILogger<RefreshSessionHandler> _logger;

    public RefreshSessionHandler(IRefreshTokenRepository tokens, IUserRepository users, IAccessTokenIssuerPort issuer, AuthSessionFactory factory, ILogger<RefreshSessionHandler> logger)
    {
        _tokens = tokens;
        _users = users;
        _issuer = issuer;
        _factory = factory;
        _logger = logger;
    }

    public async Task<Result<AuthSession>> Handle(string? refreshToken, CancellationToken ct)
    {
        if (!_issuer.IsConfigured)
        {
            return Result<AuthSession>.Fail(AuthFailure.NotConfiguredMessage, AuthFailure.NotConfigured);
        }

        if (string.IsNullOrWhiteSpace(refreshToken))
        {
            return Expired();
        }

        var stored = await _tokens.GetByHashAsync(SessionTokens.Hash(refreshToken), ct);
        if (stored is null)
        {
            return Expired();
        }

        var now = DateTime.UtcNow;
        if (stored.RevokedAt is not null)
        {
            _logger.LogWarning("Refresh token ja usado reapresentado, familia inteira revogada");
            await _tokens.RevokeFamilyAsync(stored.FamilyId, now, ct);
            return Expired();
        }

        if (stored.ExpiresAt <= now)
        {
            return Expired();
        }

        var user = await _users.GetByIdAsync(stored.UserId, ct);
        if (user is null || !user.Active)
        {
            _logger.LogWarning("Refresh recusado: usuario inexistente ou desativado, familia revogada");
            await _tokens.RevokeFamilyAsync(stored.FamilyId, now, ct);
            return Expired();
        }

        stored.RevokedAt = now;
        var session = await _factory.CreateAsync(user, stored.FamilyId, stored.ExpiresAt, ct);
        return Result<AuthSession>.Ok(session);
    }

    private static Result<AuthSession> Expired()
    {
        return Result<AuthSession>.Fail(AuthFailure.SessionExpiredMessage, AuthFailure.Unauthorized);
    }
}
