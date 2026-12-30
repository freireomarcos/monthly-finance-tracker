namespace MonthlyFinance.Contracts.Dtos;

public sealed record InvestmentLineDto(
    Guid UserBillId,
    string Name,
    string? Institution,
    string? RateText,
    bool IsActive,
    decimal Contributed,
    decimal Withdrawn,
    decimal Total,
    DateOnly? LastContribution);

public sealed record InstitutionTotalDto(string Institution, decimal Total);

public sealed record InvestmentSummaryDto(
    DateOnly? Competence,
    decimal Total,
    decimal Contributed,
    decimal Withdrawn,
    decimal ContributedThisMonth,
    decimal ContributedThisYear,
    decimal MonthlyAverage,
    decimal? IncomeSharePercent,
    IReadOnlyList<InvestmentLineDto> Investments,
    IReadOnlyList<InstitutionTotalDto> ByInstitution,
    decimal Opening = 0m,
    IReadOnlyList<OpeningDto>? Openings = null);

public sealed record OpeningDto(Guid Id, string Name, string? Institution, string? RateText, decimal Amount, DateOnly Date, string? Notes);

public sealed record AddOpeningRequest(string Name, string? Institution, string? RateText, decimal Amount, DateOnly Date, string? Notes);
