using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace MonthlyFinance.Api.Security;

public static class ClaimsPrincipalExtensions
{
    public const string RoleClaim = "role";

    public static Guid? UserId(this ClaimsPrincipal user)
    {
        return Guid.TryParse(user.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var id) ? id : null;
    }

    public static Guid RequiredUserId(this ClaimsPrincipal user)
    {
        return user.UserId() ?? throw new InvalidOperationException("Token sem identificacao do usuario.");
    }

    public static string? UserEmail(this ClaimsPrincipal user)
    {
        return user.FindFirst(JwtRegisteredClaimNames.Email)?.Value;
    }
}
