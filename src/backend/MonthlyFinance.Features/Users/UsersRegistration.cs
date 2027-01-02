using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Users;

internal static class UsersRegistration
{
    public static IServiceCollection AddUsersFeature(this IServiceCollection services)
    {
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<UsersHandler>();
        services.AddScoped<AdminInitialImporter>();
        services.AddScoped<IValidator<SetInvestmentGoalRequest>, SetInvestmentGoalRequestValidator>();

        return services;
    }
}
