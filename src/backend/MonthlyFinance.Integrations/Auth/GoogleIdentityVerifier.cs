using MonthlyFinance.Features.Auth;
using Google.Apis.Auth;
using Microsoft.Extensions.Options;

namespace MonthlyFinance.Integrations.Auth;

public class GoogleIdentityVerifier : IGoogleIdentityVerifierPort
{
    private readonly AuthOptions _options;

    public GoogleIdentityVerifier(IOptions<AuthOptions> options)
    {
        _options = options.Value;
    }

    public async Task<GoogleIdentity?> VerifyAsync(string credential, CancellationToken ct)
    {
        var settings = new GoogleJsonWebSignature.ValidationSettings
        {
            Audience = new[] { _options.GoogleClientId }
        };

        try
        {
            var payload = await GoogleJsonWebSignature.ValidateAsync(credential, settings);
            if (string.IsNullOrWhiteSpace(payload.Email))
            {
                return null;
            }

            return new GoogleIdentity(payload.Email, string.IsNullOrWhiteSpace(payload.Name) ? payload.Email : payload.Name, payload.EmailVerified);
        }
        catch (InvalidJwtException)
        {
            return null;
        }
    }
}
