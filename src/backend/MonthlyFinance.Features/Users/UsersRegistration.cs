using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features.Users;

internal static class UsersRegistration
{
    public static IServiceCollection AddUsersFeature(this IServiceCollection services)
    {
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<UsersHandler>();
        services.AddScoped<AdminInitialImporter>();

        return services;
    }
}
