using MonthlyFinance.Api.Security;
using MonthlyFinance.Features.Auth;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;

namespace MonthlyFinance.Api.Extensions;

public static class AuthenticationJwtExtensions
{
    public static IServiceCollection AddAuthenticationJwt(this IServiceCollection services, IConfiguration configuration)
    {
        var issuer = new JwtAccessTokenIssuer(configuration);
        if (issuer.SigningKey is null)
        {
            throw new InvalidOperationException($"Configure '{JwtAccessTokenIssuer.PrivateKeySetting}' (chave privada ES256 em PEM).");
        }

        services.AddSingleton(issuer);
        services.AddSingleton<IAccessTokenIssuerPort>(issuer);

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = JwtAccessTokenIssuer.Issuer,
                    ValidateAudience = true,
                    ValidAudience = JwtAccessTokenIssuer.Audience,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    RequireSignedTokens = true,
                    IssuerSigningKey = issuer.SigningKey,
                    ValidAlgorithms = new[] { SecurityAlgorithms.EcdsaSha256 },
                    NameClaimType = JwtRegisteredClaimNames.Sub,
                    RoleClaimType = ClaimsPrincipalExtensions.RoleClaim,
                    ClockSkew = TimeSpan.FromSeconds(30)
                };
            });

        services.AddAuthorization();

        return services;
    }
}
