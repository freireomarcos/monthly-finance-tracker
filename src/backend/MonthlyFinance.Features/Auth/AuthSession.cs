using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Auth;

public sealed record AuthSession(AuthSessionDto Body, string RefreshToken, DateTime RefreshExpiresAtUtc);

public static class AuthFailure
{
    public const string Unauthorized = "unauthorized";
    public const string Forbidden = "forbidden";
    public const string NotConfigured = "not-configured";

    public const string NotConfiguredMessage = "O login ainda não foi configurado no servidor.";
    public const string InvalidCredentialMessage = "Não foi possível validar o login com o Google.";
    public const string NotAllowedMessage = "Esta conta não está liberada para usar o aplicativo.";
    public const string DisabledMessage = "Esta conta está desativada.";
    public const string SessionExpiredMessage = "Sessão expirada. Entre novamente.";
}
