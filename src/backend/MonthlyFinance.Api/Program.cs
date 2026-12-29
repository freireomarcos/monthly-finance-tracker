using System.Globalization;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using MonthlyFinance.Api;
using MonthlyFinance.Api.Extensions;
using MonthlyFinance.Api.Security;
using MonthlyFinance.Features;
using MonthlyFinance.Integrations;
using MonthlyFinance.Integrations.Documents;
using Microsoft.AspNetCore.Mvc.Authorization;
using PdfSharp.Fonts;
using Serilog;

Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);
GlobalFontSettings.FontResolver = new InterFontResolver();

var defaultCulture = new CultureInfo("pt-BR");
CultureInfo.DefaultThreadCurrentCulture = defaultCulture;
CultureInfo.DefaultThreadCurrentUICulture = defaultCulture;

const long DefaultMaxBodyBytes = 256 * 1024;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilogApi();

builder.Services.AddControllers(options =>
{
    options.Filters.Add(new AuthorizeFilter());
}).AddJsonOptions(options =>
{
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
});

builder.Services.AddFeatures(builder.Configuration);
builder.Services.AddHealth();
builder.Services.AddIntegrations();
builder.Services.AddAuthenticationJwt(builder.Configuration);
builder.Services.AddCorsFromConfiguration(builder.Configuration);

builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();

var rateLimits = builder.Configuration.GetSection("Security:RateLimit").Get<RateLimitOptions>() ?? new RateLimitOptions();

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
    {
        var userId = context.User.UserId()?.ToString();
        return RateLimitPartition.GetFixedWindowLimiter(userId ?? "anonymous", _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = userId is null ? rateLimits.Anonymous : rateLimits.General,
            Window = TimeSpan.FromMinutes(1)
        });
    });

    options.AddPolicy("auth", context => RateLimitPartition.GetFixedWindowLimiter(
        "auth:" + (context.Connection.RemoteIpAddress?.ToString() ?? "unknown"),
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1) }));
});

builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = DefaultMaxBodyBytes);
builder.Services.Configure<IISServerOptions>(options => options.MaxRequestBodySize = DefaultMaxBodyBytes);

var app = builder.Build();

await app.ExecuteInitialImportersAsync();

app.UseSerilogRequestLogging();
app.UseExceptionHandler();
app.UseMiddleware<ClientNetworkMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Referrer-Policy"] = "no-referrer";
    context.Response.Headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'; sandbox";
    await next();
});

app.UseHttpsRedirection();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapControllers();
app.MapHealth();

try
{
    app.Run();
}
catch (Exception example)
{
    Log.Fatal(example, "Aplicacao encerrada de forma inesperada");
}
finally
{
    Log.CloseAndFlush();
}

public partial class Program
{
}
