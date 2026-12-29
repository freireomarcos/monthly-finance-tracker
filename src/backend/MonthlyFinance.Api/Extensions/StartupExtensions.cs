using MonthlyFinance.Features.Users;

namespace MonthlyFinance.Api.Extensions;

public static class StartupExtensions
{
    public static async Task ExecuteInitialImportersAsync(this WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var adminImporter = scope.ServiceProvider.GetRequiredService<AdminInitialImporter>();
        await adminImporter.ExecuteAsync(CancellationToken.None);
    }
}
