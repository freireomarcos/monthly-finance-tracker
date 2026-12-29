using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features.Auth;

internal static class AuthRegistration
{
    public static IServiceCollection AddAuthFeature(this IServiceCollection services)
    {
        services.AddScoped<AuthSessionFactory>();
        services.AddScoped<SignInWithGoogleHandler>();
        services.AddScoped<RefreshSessionHandler>();
        services.AddScoped<SignOutHandler>();
        services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();

        return services;
    }
}
