using MonthlyFinance.Features.Auth;
using MonthlyFinance.Features.Registrations;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Incomes;
using MonthlyFinance.Features.Investments;
using MonthlyFinance.Features.MonthlyBills;
using MonthlyFinance.Features.Reports;
using MonthlyFinance.Features.UserBills;
using MonthlyFinance.Features.Users;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features;

public static class FeaturesServiceCollectionExtensions
{
    public static IServiceCollection AddFeatures(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddPersistence(configuration);
        services.AddAuthFeature();
        services.Configure<AuthOptions>(configuration.GetSection("Auth"));
        services.AddUsersFeature();
        services.Configure<BootstrapOptions>(configuration.GetSection("Bootstrap"));
        services.AddCatalogFeature();
        services.AddUserBillsFeature();
        services.AddMonthlyBillsFeature();
        services.AddIncomesFeature();
        services.AddReportsFeature();
        services.AddInvestmentsFeature();

        return services;
    }
}
