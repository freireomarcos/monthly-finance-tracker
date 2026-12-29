namespace MonthlyFinance.Contracts.Dtos;

public sealed record UserBillDto(Guid Id, int? BillTemplateId, int BillCategoryId, string Name, decimal DefaultAmount, bool IsActive, string? Notes, int? DueDay, string? Institution = null, string? RateText = null);

public sealed record UserBillRequest(string Name, int BillCategoryId, decimal DefaultAmount, bool IncludeInCurrentMonth, string? Notes = null, int? DueDay = null, string? Institution = null, string? RateText = null);

public sealed record AddFromTemplatesRequest(IReadOnlyList<int> TemplateIds, bool IncludeInCurrentMonth);

public sealed record SetActiveRequest(bool IsActive);
