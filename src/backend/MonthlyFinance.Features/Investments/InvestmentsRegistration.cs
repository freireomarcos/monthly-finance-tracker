using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features.Investments;

internal static class InvestmentsRegistration
{
    public static IServiceCollection AddInvestmentsFeature(this IServiceCollection services)
    {
        services.AddScoped<IInvestmentReader, InvestmentReader>();
        services.AddScoped<GetInvestmentsHandler>();

        return services;
    }
}
