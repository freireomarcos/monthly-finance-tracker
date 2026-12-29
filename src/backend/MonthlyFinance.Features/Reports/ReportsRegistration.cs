using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features.Reports;

internal static class ReportsRegistration
{
    public static IServiceCollection AddReportsFeature(this IServiceCollection services)
    {
        services.AddScoped<GetCategoryReportHandler>();
        services.AddScoped<GetMonthReportHandler>();

        return services;
    }
}
