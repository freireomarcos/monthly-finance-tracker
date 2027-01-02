namespace MonthlyFinance.Features.Users;

public class User
{
    public const decimal DefaultInvestmentGoal = 2000m;

    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public bool Active { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime LastSignInAt { get; set; }
    public decimal MonthlyInvestmentGoal { get; set; } = DefaultInvestmentGoal;
    public List<UserRole> Roles { get; set; } = new();
}
