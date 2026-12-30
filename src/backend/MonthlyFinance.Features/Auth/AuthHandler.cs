using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Rules;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.Users;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace MonthlyFinance.Features.Auth;

/// <summary>Sessao: login com Google, renovacao por refresh token (com rotacao e revogacao da familia) e logout.</summary>
public class AuthHandler
{
    private static readonly TimeSpan PurgeAge = TimeSpan.FromDays(1);

    private readonly IGoogleIdentityVerifierPort _verifier;
    private readonly IAccessTokenIssuerPort _issuer;
    private readonly IRefreshTokenRepository _tokens;
    private readonly IUserRepository _users;
    private readonly AuthOptions _options;
    private readonly ILogger<AuthHandler> _logger;

    public AuthHandler(
        IGoogleIdentityVerifierPort verifier,
        IAccessTokenIssuerPort issuer,
        IRefreshTokenRepository tokens,
        IUserRepository users,
        IOptions<AuthOptions> options,
        ILogger<AuthHandler> logger)
    {
        _verifier = verifier;
        _issuer = issuer;
        _tokens = tokens;
        _users = users;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<Result<AuthSession>> SignIn(GoogleSignInRequest request, CancellationToken ct)
    {
        if (!_issuer.IsConfigured || string.IsNullOrWhiteSpace(_options.GoogleClientId))
        {
            return Result<AuthSession>.Fail(AuthFailure.NotConfiguredMessage, AuthFailure.NotConfigured);
        }

        if (string.IsNullOrWhiteSpace(request.Credential))
        {
            return Result<AuthSession>.Fail(AuthFailure.InvalidCredentialMessage, AuthFailure.Unauthorized);
        }

        var identity = await _verifier.VerifyAsync(request.Credential, ct);
        if (identity is null)
        {
            _logger.LogWarning("Login recusado: credencial do Google invalida ou expirada");
            return Result<AuthSession>.Fail(AuthFailure.InvalidCredentialMessage, AuthFailure.Unauthorized);
        }

        if (!IsAllowed(identity))
        {
            _logger.LogWarning("Login recusado: conta fora da lista de liberados");
            return Result<AuthSession>.Fail(AuthFailure.NotAllowedMessage, AuthFailure.Forbidden);
        }

        var user = await SignInUser(identity, ct);
        if (!user.Active)
        {
            _logger.LogWarning("Login recusado: conta desativada");
            return Result<AuthSession>.Fail(AuthFailure.DisabledMessage, AuthFailure.Forbidden);
        }

        await _tokens.PurgeExpiredAsync(DateTime.UtcNow - PurgeAge, ct);
        var session = await CreateSession(user, Guid.NewGuid(), DateTime.UtcNow.AddHours(_options.SessionHours), ct);
        _logger.LogInformation("Login concluido, sessao de {Horas} h", _options.SessionHours);
        return Result<AuthSession>.Ok(session);
    }

    public async Task<Result<AuthSession>> Refresh(string? refreshToken, CancellationToken ct)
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
        return Result<AuthSession>.Ok(await CreateSession(user, stored.FamilyId, stored.ExpiresAt, ct));
    }

    public async Task<Result> SignOut(string? refreshToken, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
        {
            return Result.Ok();
        }

        var stored = await _tokens.GetByHashAsync(SessionTokens.Hash(refreshToken), ct);
        if (stored is not null)
        {
            await _tokens.RevokeFamilyAsync(stored.FamilyId, DateTime.UtcNow, ct);
        }

        return Result.Ok();
    }

    private static Result<AuthSession> Expired()
    {
        return Result<AuthSession>.Fail(AuthFailure.SessionExpiredMessage, AuthFailure.Unauthorized);
    }

    private bool IsAllowed(GoogleIdentity identity)
    {
        if (!identity.EmailVerified || string.IsNullOrWhiteSpace(identity.Email))
        {
            return false;
        }

        return _options.AllowedEmails.Count == 0
            || _options.AllowedEmails.Any(allowed => string.Equals(allowed.Trim(), identity.Email.Trim(), StringComparison.OrdinalIgnoreCase));
    }

    private async Task<User> SignInUser(GoogleIdentity identity, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var user = await _users.GetByEmailAsync(identity.Email, ct);
        if (user is null)
        {
            user = new User { Id = SequentialGuid.New(), Email = identity.Email, Name = identity.Name, Active = true, CreatedAt = now, LastSignInAt = now };
            foreach (var role in AppRoles.NewUser)
            {
                user.Roles.Add(new UserRole { UserId = user.Id, Role = role });
            }

            await _users.AddAsync(user, ct);
            _logger.LogInformation("Usuario criado no primeiro login");
            return user;
        }

        user.Name = identity.Name;
        user.LastSignInAt = now;
        await _users.SaveAsync(ct);
        return user;
    }

    private async Task<AuthSession> CreateSession(User user, Guid familyId, DateTime refreshExpiresAtUtc, CancellationToken ct)
    {
        var userDto = UserMapper.ToDto(user);
        var validity = TimeSpan.FromMinutes(_options.AccessMinutes);
        var access = _issuer.Issue(user.Id, user.Email, userDto.Roles, validity);

        var refreshToken = SessionTokens.NewRefreshToken();
        await _tokens.AddAsync(new RefreshToken
        {
            Id = SequentialGuid.New(),
            FamilyId = familyId,
            UserId = user.Id,
            TokenHash = SessionTokens.Hash(refreshToken),
            CreatedAt = DateTime.UtcNow,
            ExpiresAt = refreshExpiresAtUtc
        }, ct);

        return new AuthSession(new AuthSessionDto(access.Token, (int)validity.TotalSeconds, userDto), refreshToken, refreshExpiresAtUtc);
    }
}
