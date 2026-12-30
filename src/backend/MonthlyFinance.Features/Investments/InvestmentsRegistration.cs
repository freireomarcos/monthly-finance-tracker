using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Investments;

internal static class InvestmentsRegistration
{
    public static IServiceCollection AddInvestmentsFeature(this IServiceCollection services)
    {
        services.AddScoped<IInvestmentReader, InvestmentReader>();
        services.AddScoped<InvestmentsHandler>();
        services.AddScoped<IValidator<AddOpeningRequest>, AddOpeningRequestValidator>();

        return services;
    }
}
