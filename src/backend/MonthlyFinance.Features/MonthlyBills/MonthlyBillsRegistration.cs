using FluentValidation;
using MonthlyFinance.Contracts.Dtos;
using Microsoft.Extensions.DependencyInjection;

namespace MonthlyFinance.Features.MonthlyBills;

internal static class MonthlyBillsRegistration
{
    public static IServiceCollection AddMonthlyBillsFeature(this IServiceCollection services)
    {
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<IMonthlyBillRepository, MonthlyBillRepository>();
        services.AddScoped<IMonthReader, MonthReader>();
        services.AddScoped<MonthGuard>();
        services.AddScoped<OpenMonthHandler>();
        services.AddScoped<ListMonthsHandler>();
        services.AddScoped<GetMonthHandler>();
        services.AddScoped<AddMonthlyBillHandler>();
        services.AddScoped<AddOneOffBillHandler>();
        services.AddScoped<UpdateMonthlyBillHandler>();
        services.AddScoped<RemoveMonthlyBillHandler>();
        services.AddScoped<RegisterPaymentHandler>();
        services.AddScoped<RemovePaymentHandler>();
        services.AddScoped<RegisterWithdrawalHandler>();
        services.AddScoped<RemoveWithdrawalHandler>();
        services.AddScoped<IValidator<AddMonthlyBillRequest>, AddMonthlyBillRequestValidator>();
        services.AddScoped<IValidator<AddOneOffBillRequest>, AddOneOffBillRequestValidator>();
        services.AddScoped<IValidator<UpdateMonthlyBillRequest>, UpdateMonthlyBillRequestValidator>();
        services.AddScoped<IValidator<RegisterPaymentRequest>, RegisterPaymentRequestValidator>();
        services.AddScoped<IValidator<RegisterWithdrawalRequest>, RegisterWithdrawalRequestValidator>();

        return services;
    }
}
