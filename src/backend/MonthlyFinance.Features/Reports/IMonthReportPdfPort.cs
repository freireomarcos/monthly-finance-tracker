using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Reports;

public sealed record MonthReportModel(MonthDetailDto Month, MonthDetailDto? Previous, InvestmentSummaryDto? Investments, DateTimeOffset GeneratedAt, IReadOnlyList<MonthSummaryDto>? Timeline = null, IReadOnlyList<MonthDetailDto>? History = null);

public sealed record MonthReportFile(byte[] Content, string FileName);

public interface IMonthReportPdfPort
{
    Task<byte[]> GenerateAsync(MonthReportModel model, CancellationToken ct);
}
