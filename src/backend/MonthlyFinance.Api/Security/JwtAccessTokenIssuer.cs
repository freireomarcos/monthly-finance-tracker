using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using MonthlyFinance.Features.Auth;
using Microsoft.IdentityModel.Tokens;

namespace MonthlyFinance.Api.Security;

public class JwtAccessTokenIssuer : IAccessTokenIssuerPort
{
    public const string Issuer = "MonthlyFinance.Api";
    public const string Audience = "MonthlyFinance.Api";
    public const string PrivateKeySetting = "Auth:TokenPrivateKeyPem";

    private readonly ECDsaSecurityKey? _key;

    public JwtAccessTokenIssuer(IConfiguration configuration)
    {
        _key = CreateKey(configuration[PrivateKeySetting]);
    }

    public bool IsConfigured => _key is not null;

    public SecurityKey? SigningKey => _key;

    public IssuedAccessToken Issue(Guid userId, string email, IReadOnlyList<string> roles, TimeSpan validity)
    {
        if (_key is null)
        {
            throw new InvalidOperationException($"Configuracao '{PrivateKeySetting}' nao definida.");
        }

        var now = DateTime.UtcNow;
        var expires = now.Add(validity);
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, userId.ToString()),
            new(JwtRegisteredClaimNames.Email, email),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N")),
            new(JwtRegisteredClaimNames.Iat, new DateTimeOffset(now).ToUnixTimeSeconds().ToString(), ClaimValueTypes.Integer64)
        };

        claims.AddRange(roles.Select(role => new Claim(ClaimsPrincipalExtensions.RoleClaim, role)));

        var token = new JwtSecurityToken(
            issuer: Issuer,
            audience: Audience,
            claims: claims,
            notBefore: now.AddSeconds(-5),
            expires: expires,
            signingCredentials: new SigningCredentials(_key, SecurityAlgorithms.EcdsaSha256));

        return new IssuedAccessToken(new JwtSecurityTokenHandler().WriteToken(token), expires);
    }

    private static ECDsaSecurityKey? CreateKey(string? privateKeyPem)
    {
        if (string.IsNullOrWhiteSpace(privateKeyPem))
        {
            return null;
        }

        var ecdsa = ECDsa.Create();
        try
        {
            ecdsa.ImportFromPem(privateKeyPem);
        }
        catch (Exception example) when (example is ArgumentException or CryptographicException)
        {
            ecdsa.Dispose();
            throw new InvalidOperationException($"Configuracao '{PrivateKeySetting}' nao e uma chave privada PEM valida.", example);
        }

        var key = new ECDsaSecurityKey(ecdsa);
        key.KeyId = Base64UrlEncoder.Encode(SHA256.HashData(ecdsa.ExportSubjectPublicKeyInfo()))[..16];
        return key;
    }
}
