using MonthlyFinance.Api.Security;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Auth;
using MonthlyFinance.Features.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace MonthlyFinance.Api.Controllers;

[Route("api/auth")]
public class AuthController : ApiControllerBase
{
    public const string RefreshCookie = "mf_refresh";
    public const string RequestedWithHeader = "X-Requested-With";
    public const string RequestedWithValue = "MonthlyFinance";

    private readonly AuthHandler _auth;
    private readonly UsersHandler _users;
    private readonly bool _secureCookie;

    public AuthController(AuthHandler auth, UsersHandler users, IConfiguration configuration)
    {
        _auth = auth;
        _users = users;
        _secureCookie = !string.Equals(configuration["Auth:CookieSecure"], "false", StringComparison.OrdinalIgnoreCase);
    }

    [HttpPost("google")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthSessionDto>> SignInWithGoogle(GoogleSignInRequest request, CancellationToken ct)
    {
        if (!HasRequestedWithHeader())
        {
            return Forbid();
        }

        var result = await _auth.SignIn(request, ct);
        return Respond(result);
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthSessionDto>> Refresh(CancellationToken ct)
    {
        if (!HasRequestedWithHeader())
        {
            return Forbid();
        }

        var result = await _auth.Refresh(Request.Cookies[RefreshCookie], ct);
        if (result.IsFailure)
        {
            ClearRefreshCookie();
        }

        return Respond(result);
    }

    [HttpPost("logout")]
    [AllowAnonymous]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        if (!HasRequestedWithHeader())
        {
            return Forbid();
        }

        await _auth.SignOut(Request.Cookies[RefreshCookie], ct);
        ClearRefreshCookie();
        return NoContent();
    }

    [HttpGet("me")]
    public async Task<ActionResult<AuthUserDto>> Me(CancellationToken ct)
    {
        return (await _users.GetCurrent(CurrentUserId, ct)).ToActionResult();
    }

    private ActionResult<AuthSessionDto> Respond(Result<AuthSession> result)
    {
        if (result.IsFailure)
        {
            var error = result.Errors[0];
            var body = new { errors = new[] { error.Message } };
            return error.Code switch
            {
                AuthFailure.Unauthorized => Unauthorized(body),
                AuthFailure.Forbidden => StatusCode(StatusCodes.Status403Forbidden, body),
                AuthFailure.NotConfigured => StatusCode(StatusCodes.Status503ServiceUnavailable, body),
                _ => BadRequest(body)
            };
        }

        var session = result.Value;
        Response.Cookies.Append(RefreshCookie, session.RefreshToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = _secureCookie,
            SameSite = SameSiteMode.Strict,
            Path = CookiePath(),
            Expires = new DateTimeOffset(DateTime.SpecifyKind(session.RefreshExpiresAtUtc, DateTimeKind.Utc))
        });
        Response.Headers.CacheControl = "no-store";
        return Ok(session.Body);
    }

    private bool HasRequestedWithHeader()
    {
        return Request.Headers.TryGetValue(RequestedWithHeader, out var value) && value == RequestedWithValue;
    }

    private void ClearRefreshCookie()
    {
        Response.Cookies.Delete(RefreshCookie, new CookieOptions { Path = CookiePath(), Secure = _secureCookie, SameSite = SameSiteMode.Strict, HttpOnly = true });
    }

    private string CookiePath()
    {
        return $"{Request.PathBase}/api/auth";
    }
}
