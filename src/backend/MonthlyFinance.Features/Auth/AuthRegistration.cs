using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features.Auth;

internal static class AuthRegistration
{
    public static IServiceCollection AddAuthFeature(this IServiceCollection services)
    {
        services.AddScoped<AuthHandler>();
        services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();

        return services;
    }
}
