namespace MonthlyFinance.Features.UserBills;

public class UserBill
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public int? BillTemplateId { get; set; }
    public int BillCategoryId { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal DefaultAmount { get; set; }
    public string? Notes { get; set; }
    public int? DueDay { get; set; }
    public string? Institution { get; set; }
    public string? RateText { get; set; }
    public bool IsActive { get; set; }
    public bool IsOneOff { get; set; }
}
