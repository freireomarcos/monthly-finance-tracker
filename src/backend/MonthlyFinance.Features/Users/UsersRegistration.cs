using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features.Users;

internal static class UsersRegistration
{
    public static IServiceCollection AddUsersFeature(this IServiceCollection services)
    {
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<GetCurrentUserHandler>();
        services.AddScoped<AdminInitialImporter>();

        return services;
    }
}
