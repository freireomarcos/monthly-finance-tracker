using FluentValidation;
using MonthlyFinance.Contracts.Dtos;
using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features.UserBills;

internal static class UserBillsRegistration
{
    public static IServiceCollection AddUserBillsFeature(this IServiceCollection services)
    {
        services.AddScoped<IUserBillRepository, UserBillRepository>();
        services.AddScoped<ListUserBillsHandler>();
        services.AddScoped<CreateUserBillHandler>();
        services.AddScoped<UpdateUserBillHandler>();
        services.AddScoped<SetUserBillActiveHandler>();
        services.AddScoped<AddUserBillsFromTemplatesHandler>();
        services.AddScoped<IValidator<UserBillRequest>, UserBillRequestValidator>();

        return services;
    }
}
