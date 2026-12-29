using FluentValidation;
using MonthlyFinance.Contracts.Dtos;
using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features.Incomes;

internal static class IncomesRegistration
{
    public static IServiceCollection AddIncomesFeature(this IServiceCollection services)
    {
        services.AddScoped<IIncomeRepository, IncomeRepository>();
        services.AddScoped<CreateIncomeHandler>();
        services.AddScoped<UpdateIncomeHandler>();
        services.AddScoped<SetIncomeReceivedHandler>();
        services.AddScoped<RemoveIncomeHandler>();
        services.AddScoped<IValidator<IncomeRequest>, IncomeRequestValidator>();

        return services;
    }
}
