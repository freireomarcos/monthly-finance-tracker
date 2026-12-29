namespace MonthlyFinance.Features.Auth;

public sealed record GoogleIdentity(string Email, string Name, bool EmailVerified);

public sealed record IssuedAccessToken(string Token, DateTime ExpiresAtUtc);

public interface IGoogleIdentityVerifierPort
{
    Task<GoogleIdentity?> VerifyAsync(string credential, CancellationToken ct);
}

public interface IAccessTokenIssuerPort
{
    bool IsConfigured { get; }

    IssuedAccessToken Issue(Guid userId, string email, IReadOnlyList<string> roles, TimeSpan validity);
}
