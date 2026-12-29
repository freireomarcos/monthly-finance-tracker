using System.Net;

namespace MonthlyFinance.Api.Security;

public class ClientNetworkMiddleware
{
    private readonly RequestDelegate _next;
    private readonly IReadOnlyList<IPNetwork> _allowed;
    private readonly ILogger<ClientNetworkMiddleware> _logger;

    public ClientNetworkMiddleware(RequestDelegate next, IConfiguration configuration, ILogger<ClientNetworkMiddleware> logger)
    {
        _next = next;
        _logger = logger;
        _allowed = (configuration.GetSection("Security:AllowedClientNetworks").Get<string[]>() ?? Array.Empty<string>())
            .Where(n => !string.IsNullOrWhiteSpace(n))
            .Select(n => IPNetwork.Parse(n.Trim()))
            .ToList();
    }

    public async Task InvokeAsync(HttpContext context)
    {
        if (_allowed.Count == 0)
        {
            await _next(context);
            return;
        }

        var remote = context.Connection.RemoteIpAddress;
        if (remote is not null && remote.IsIPv4MappedToIPv6)
        {
            remote = remote.MapToIPv4();
        }

        if (remote is null || !_allowed.Any(n => n.Contains(remote)))
        {
            _logger.LogWarning("Requisicao recusada: origem {Origem} fora das redes permitidas", remote);
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return;
        }

        await _next(context);
    }
}
