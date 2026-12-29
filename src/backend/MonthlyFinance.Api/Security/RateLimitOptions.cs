namespace MonthlyFinance.Api.Security;

public class RateLimitOptions
{
    public int General { get; set; } = 120;
    public int Anonymous { get; set; } = 120;
    public int Heavy { get; set; } = 30;
    public int Ai { get; set; } = 10;
    public int Telemetry { get; set; } = 60;
}
