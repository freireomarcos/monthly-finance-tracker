using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Rules;
using MonthlyFinance.Features.Users;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace MonthlyFinance.Features.Auth;

public class SignInWithGoogleHandler
{
    private static readonly TimeSpan PurgeAge = TimeSpan.FromDays(1);

    private readonly IGoogleIdentityVerifierPort _verifier;
    private readonly IAccessTokenIssuerPort _issuer;
    private readonly IRefreshTokenRepository _tokens;
    private readonly IUserRepository _users;
    private readonly AuthSessionFactory _factory;
    private readonly AuthOptions _options;
    private readonly ILogger<SignInWithGoogleHandler> _logger;

    public SignInWithGoogleHandler(
        IGoogleIdentityVerifierPort verifier,
        IAccessTokenIssuerPort issuer,
        IRefreshTokenRepository tokens,
        IUserRepository users,
        AuthSessionFactory factory,
        IOptions<AuthOptions> options,
        ILogger<SignInWithGoogleHandler> logger)
    {
        _verifier = verifier;
        _issuer = issuer;
        _tokens = tokens;
        _users = users;
        _factory = factory;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<Result<AuthSession>> Handle(GoogleSignInRequest request, CancellationToken ct)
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

        var user = await SignInUserAsync(identity, ct);
        if (!user.Active)
        {
            _logger.LogWarning("Login recusado: conta desativada");
            return Result<AuthSession>.Fail(AuthFailure.DisabledMessage, AuthFailure.Forbidden);
        }

        await _tokens.PurgeExpiredAsync(DateTime.UtcNow - PurgeAge, ct);
        var session = await _factory.CreateAsync(user, Guid.NewGuid(), DateTime.UtcNow.AddHours(_options.SessionHours), ct);
        _logger.LogInformation("Login concluido, sessao de {Horas} h", _options.SessionHours);
        return Result<AuthSession>.Ok(session);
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

    private async Task<User> SignInUserAsync(GoogleIdentity identity, CancellationToken ct)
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
}
