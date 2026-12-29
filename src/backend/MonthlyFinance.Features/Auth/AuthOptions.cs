namespace MonthlyFinance.Features.Auth;

public class AuthOptions
{
    public string GoogleClientId { get; set; } = string.Empty;
    public List<string> AllowedEmails { get; set; } = new();
    public int AccessMinutes { get; set; } = 15;
    public int SessionHours { get; set; } = 8;
}
