using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Users;
using Microsoft.Extensions.Options;

namespace MonthlyFinance.Features.Auth;

public class AuthSessionFactory
{
    private readonly IAccessTokenIssuerPort _issuer;
    private readonly IRefreshTokenRepository _tokens;
    private readonly AuthOptions _options;

    public AuthSessionFactory(IAccessTokenIssuerPort issuer, IRefreshTokenRepository tokens, IOptions<AuthOptions> options)
    {
        _issuer = issuer;
        _tokens = tokens;
        _options = options.Value;
    }

    public async Task<AuthSession> CreateAsync(User user, Guid familyId, DateTime refreshExpiresAtUtc, CancellationToken ct)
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
