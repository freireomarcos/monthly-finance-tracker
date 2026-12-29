using System.Security.Cryptography;
using System.Text;

namespace MonthlyFinance.Features.Auth;

public static class SessionTokens
{
    public static string NewRefreshToken()
    {
        return Base64Url(RandomNumberGenerator.GetBytes(32));
    }

    public static string Hash(string refreshToken)
    {
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(refreshToken)));
    }

    private static string Base64Url(byte[] bytes)
    {
        return Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }
}
