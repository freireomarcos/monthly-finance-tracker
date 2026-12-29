using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.UserBills;

public static class UserBillMapper
{
    public static UserBillDto ToDto(UserBill bill)
    {
        return new UserBillDto(bill.Id, bill.BillTemplateId, bill.BillCategoryId, bill.Name, bill.DefaultAmount, bill.IsActive, bill.Notes, bill.DueDay, bill.Institution, bill.RateText);
    }
}
