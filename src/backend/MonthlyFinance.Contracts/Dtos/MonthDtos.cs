using MonthlyFinance.Contracts.Rules;

namespace MonthlyFinance.Contracts.Dtos;

public sealed record MonthTotalsDto(
    decimal Planned,
    decimal Paid,
    decimal Due,
    decimal Surplus,
    decimal IncomePlanned,
    decimal InvestmentPlanned,
    decimal Invested,
    decimal Withdrawn,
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
    IReadOnlyList<PaymentDto> Payments,
    bool IsInvestment = false,
    string? Institution = null,
    string? RateText = null,
    IReadOnlyList<WithdrawalDto>? Withdrawals = null,
    bool IsOneOff = false);

public sealed record WithdrawalDto(Guid Id, decimal Amount, DateOnly Date, string? Notes);

public sealed record IncomeDto(Guid Id, string Description, decimal Amount);

public sealed record MonthDetailDto(
    DateOnly Competence,
    bool IsEditable,
    MonthTotalsDto Totals,
    IReadOnlyList<MonthBillDto> Bills,
    IReadOnlyList<IncomeDto> Incomes);

public sealed record AddMonthlyBillRequest(Guid UserBillId, decimal PlannedAmount);

public sealed record AddOneOffBillRequest(string Name, int BillCategoryId, decimal PlannedAmount, int? DueDay, string? Notes);

public sealed record UpdateMonthlyBillRequest(decimal PlannedAmount, string? Notes);

public sealed record RegisterPaymentRequest(decimal Amount, DateOnly PaidAt, int PaymentMethodId, string? Notes);

public sealed record RegisterWithdrawalRequest(decimal Amount, DateOnly Date, string? Notes);

public sealed record IncomeRequest(string Description, decimal Amount);

public sealed record CategoryReportLineDto(int BillCategoryId, string BillCategoryName, decimal Planned, decimal Paid, decimal Due, decimal Surplus, bool IsInvestment = false);
