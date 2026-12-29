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
        services.AddScoped<GetCatalogHandler>();
        services.AddScoped<CreateBillCategoryHandler>();
        services.AddScoped<UpdateBillCategoryHandler>();
        services.AddScoped<SetBillCategoryActiveHandler>();
        services.AddScoped<CreatePaymentMethodHandler>();
        services.AddScoped<UpdatePaymentMethodHandler>();
        services.AddScoped<SetPaymentMethodActiveHandler>();
        services.AddScoped<CreateCardHandler>();
        services.AddScoped<UpdateCardHandler>();
        services.AddScoped<SetCardActiveHandler>();
        services.AddScoped<CreateOperationTypeHandler>();
        services.AddScoped<UpdateOperationTypeHandler>();
        services.AddScoped<SetOperationTypeActiveHandler>();
        services.AddScoped<CreateBillTemplateHandler>();
        services.AddScoped<UpdateBillTemplateHandler>();
        services.AddScoped<SetBillTemplateActiveHandler>();
        services.AddScoped<IValidator<BillCategoryRequest>, BillCategoryRequestValidator>();
        services.AddScoped<IValidator<PaymentMethodRequest>, PaymentMethodRequestValidator>();
        services.AddScoped<IValidator<CardRequest>, CardRequestValidator>();
        services.AddScoped<IValidator<OperationTypeRequest>, OperationTypeRequestValidator>();
        services.AddScoped<IValidator<BillTemplateRequest>, BillTemplateRequestValidator>();

        return services;
    }
}
