using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.UserBills;

namespace MonthlyFinance.Features.MonthlyBills;

public class MonthlyBill
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid UserBillId { get; set; }
    public DateOnly Competence { get; set; }
    public decimal PlannedAmount { get; set; }
    public string? Notes { get; set; }

    public UserBill? UserBill { get; set; }
    public List<Payment> Payments { get; set; } = new();
    public List<Withdrawal> Withdrawals { get; set; } = new();

    public static MonthlyBill Create(Guid userId, Guid userBillId, DateOnly competence, decimal planned)
    {
        return new MonthlyBill { Id = SequentialGuid.New(), UserId = userId, UserBillId = userBillId, Competence = competence, PlannedAmount = planned };
    }

    public decimal PaidAmount()
    {
        return Payments.Sum(p => p.Amount);
    }
}

public class Payment
{
    public Guid Id { get; set; }
    public Guid MonthlyBillId { get; set; }
    public decimal Amount { get; set; }
    public DateOnly PaidAt { get; set; }
    public int PaymentMethodId { get; set; }
    public string? Notes { get; set; }
}

public class Withdrawal
{
    public Guid Id { get; set; }
    public Guid MonthlyBillId { get; set; }
    public decimal Amount { get; set; }
    public DateOnly Date { get; set; }
    public string? Notes { get; set; }
}
