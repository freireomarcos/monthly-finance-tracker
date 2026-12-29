namespace MonthlyFinance.Features.Incomes;

public class Income
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public DateOnly Competence { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public bool IsReceived { get; set; }

    public static Income Create(Guid userId, DateOnly competence, string description, decimal amount)
    {
        return new Income
        {
            Id = SequentialGuid.New(),
            UserId = userId,
            Competence = competence,
            Description = description.Trim(),
            Amount = amount,
            IsReceived = false
        };
    }
}
