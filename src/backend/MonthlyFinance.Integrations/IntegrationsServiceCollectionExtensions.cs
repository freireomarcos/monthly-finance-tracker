using MonthlyFinance.Features.Auth;
using MonthlyFinance.Features.Reports;
using MonthlyFinance.Integrations.Documents;
using MonthlyFinance.Integrations.Auth;
using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Integrations;

public static class IntegrationsServiceCollectionExtensions
{
    public static IServiceCollection AddIntegrations(this IServiceCollection services)
    {
        services.AddScoped<IGoogleIdentityVerifierPort, GoogleIdentityVerifier>();
        services.AddScoped<IMonthReportPdfPort, PdfMonthReportAdapter>();

        return services;
    }
}
