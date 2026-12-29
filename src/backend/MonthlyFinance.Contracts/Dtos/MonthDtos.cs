using MonthlyFinance.Contracts.Rules;

namespace MonthlyFinance.Contracts.Dtos;

public sealed record MonthTotalsDto(
    decimal Planned,
    decimal Paid,
    decimal Due,
    decimal Surplus,
    decimal IncomePlanned,
    decimal IncomeReceived,
    decimal Projected);

public sealed record MonthSummaryDto(DateOnly Competence, MonthTotalsDto Totals);

public sealed record PaymentDto(Guid Id, decimal Amount, DateOnly PaidAt, int PaymentMethodId, string PaymentMethodName, string? Notes);

public sealed record MonthBillDto(
    Guid Id,
    Guid UserBillId,
    string Name,
    int BillCategoryId,
    string BillCategoryName,
    decimal PlannedAmount,
    decimal? PreviousPlannedAmount,
    decimal PaidAmount,
    decimal Balance,
    decimal Surplus,
    BillStatus Status,
    string? Notes,
    string? UserBillNotes,
    DateOnly? DueDate,
    IReadOnlyList<PaymentDto> Payments);

public sealed record IncomeDto(Guid Id, string Description, decimal Amount, bool IsReceived);

public sealed record MonthDetailDto(
    DateOnly Competence,
    bool IsEditable,
    MonthTotalsDto Totals,
    IReadOnlyList<MonthBillDto> Bills,
    IReadOnlyList<IncomeDto> Incomes);

public sealed record AddMonthlyBillRequest(Guid UserBillId, decimal PlannedAmount);

public sealed record UpdateMonthlyBillRequest(decimal PlannedAmount, string? Notes);

public sealed record RegisterPaymentRequest(decimal Amount, DateOnly PaidAt, int PaymentMethodId, string? Notes);

public sealed record IncomeRequest(string Description, decimal Amount);

public sealed record SetReceivedRequest(bool IsReceived);

public sealed record CategoryReportLineDto(int BillCategoryId, string BillCategoryName, decimal Planned, decimal Paid, decimal Due, decimal Surplus);
