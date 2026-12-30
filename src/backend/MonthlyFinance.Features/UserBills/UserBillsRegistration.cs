using FluentValidation;
using MonthlyFinance.Contracts.Dtos;
using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features.UserBills;

internal static class UserBillsRegistration
{
    public static IServiceCollection AddUserBillsFeature(this IServiceCollection services)
    {
        services.AddScoped<IUserBillRepository, UserBillRepository>();
        services.AddScoped<UserBillsHandler>();
        services.AddScoped<IValidator<UserBillRequest>, UserBillRequestValidator>();

        return services;
    }
}
