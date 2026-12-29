using MonthlyFinance.BuildingBlocks.Results;

namespace MonthlyFinance.Features.Auth;

public class SignOutHandler
{
    private readonly IRefreshTokenRepository _tokens;

    public SignOutHandler(IRefreshTokenRepository tokens)
    {
        _tokens = tokens;
    }

    public async Task<Result> Handle(string? refreshToken, CancellationToken ct)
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
}
