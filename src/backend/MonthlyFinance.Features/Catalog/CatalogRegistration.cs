using FluentValidation;
using MonthlyFinance.Contracts.Dtos;
using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features.Catalog;

internal static class CatalogRegistration
{
    public static IServiceCollection AddCatalogFeature(this IServiceCollection services)
    {
        services.AddScoped<ICatalogReadPort, CatalogReadAdapter>();
        services.AddScoped<ICatalogAdminRepository, CatalogAdminRepository>();
        services.AddScoped<CatalogHandler>();
        services.AddScoped<IValidator<BillCategoryRequest>, BillCategoryRequestValidator>();
        services.AddScoped<IValidator<PaymentMethodRequest>, PaymentMethodRequestValidator>();
        services.AddScoped<IValidator<CardRequest>, CardRequestValidator>();
        services.AddScoped<IValidator<OperationTypeRequest>, OperationTypeRequestValidator>();
        services.AddScoped<IValidator<BillTemplateRequest>, BillTemplateRequestValidator>();

        return services;
    }
}
