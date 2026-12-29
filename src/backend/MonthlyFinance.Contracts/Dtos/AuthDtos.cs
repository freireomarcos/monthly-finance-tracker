namespace MonthlyFinance.Contracts.Dtos;

public sealed record GoogleSignInRequest(string Credential);

public sealed record AuthUserDto(Guid Id, string Email, string Name, IReadOnlyList<string> Roles);

public sealed record AuthSessionDto(string AccessToken, int ExpiresInSeconds, AuthUserDto User);
