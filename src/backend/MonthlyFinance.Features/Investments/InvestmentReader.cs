using Dapper;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Rules;
using MonthlyFinance.Features.Persistence;

namespace MonthlyFinance.Features.Investments;

public class InvestmentReader : IInvestmentReader
{
    private readonly ISqlConnectionFactory _connections;

    public InvestmentReader(ISqlConnectionFactory connections)
    {
        _connections = connections;
    }

    public async Task<InvestmentSummaryDto> GetAsync(Guid userId, CancellationToken ct)
    {
        const string sql = """
            SELECT u.Id AS UserBillId, u.Name, u.Institution, u.RateText, u.IsActive,
                ISNULL((SELECT SUM(p.Amount) FROM Payments p JOIN MonthlyBills b ON b.Id = p.MonthlyBillId WHERE b.UserBillId = u.Id), 0) AS Contributed,
                ISNULL((SELECT SUM(w.Amount) FROM Withdrawals w JOIN MonthlyBills b ON b.Id = w.MonthlyBillId WHERE b.UserBillId = u.Id), 0) AS Withdrawn,
                (SELECT MAX(p.PaidAt) FROM Payments p JOIN MonthlyBills b ON b.Id = p.MonthlyBillId WHERE b.UserBillId = u.Id) AS LastContribution
            FROM UserBills u
            JOIN BillCategories c ON c.Id = u.BillCategoryId
            WHERE u.UserId = @UserId AND c.IsInvestment = 1;
            SELECT b.Competence, ISNULL(SUM(CASE WHEN c.IsInvestment = 1 THEN p.Amount ELSE 0 END), 0) AS Amount
            FROM MonthlyBills b
            JOIN UserBills u ON u.Id = b.UserBillId
            JOIN BillCategories c ON c.Id = u.BillCategoryId
            LEFT JOIN Payments p ON p.MonthlyBillId = b.Id
            WHERE b.UserId = @UserId
            GROUP BY b.Competence;
            SELECT o.Id, o.Name, o.Institution, o.RateText, o.Amount, o.Date, o.Notes
            FROM InvestmentOpenings o
            WHERE o.UserId = @UserId
            ORDER BY o.Date DESC, o.Name;
            """;

        using var connection = _connections.CreateConnection();
        using var grid = await connection.QueryMultipleAsync(new CommandDefinition(sql, new { UserId = userId }, cancellationToken: ct));
        var lines = (await grid.ReadAsync<LineRow>()).Select(r => new InvestmentLine(r.UserBillId, r.Name, r.Institution, r.RateText, r.IsActive, r.Contributed, r.Withdrawn, r.LastContribution)).ToList();
        var months = (await grid.ReadAsync<MonthRow>()).Select(r => new MonthContribution(r.Competence, r.Amount)).ToList();
        var openings = (await grid.ReadAsync<OpeningRow>()).Select(r => new OpeningDto(r.Id, r.Name, r.Institution, r.RateText, r.Amount, r.Date, r.Notes)).ToList();
        DateOnly? latest = months.Count == 0 ? null : months.Max(m => m.Competence);

        var income = 0m;
        if (latest is not null)
        {
            income = await connection.ExecuteScalarAsync<decimal>(new CommandDefinition(
                "SELECT ISNULL(SUM(Amount), 0) FROM Incomes WHERE UserId = @UserId AND Competence = @Competence",
                new { UserId = userId, Competence = latest.Value },
                cancellationToken: ct));
        }

        return InvestmentRules.Summarize(lines, months, latest, income, openings);
    }

    private sealed class LineRow
    {
        public Guid UserBillId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Institution { get; set; }
        public string? RateText { get; set; }
        public bool IsActive { get; set; }
        public decimal Contributed { get; set; }
        public decimal Withdrawn { get; set; }
        public DateOnly? LastContribution { get; set; }
    }

    private sealed class OpeningRow
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Institution { get; set; }
        public string? RateText { get; set; }
        public decimal Amount { get; set; }
        public DateOnly Date { get; set; }
        public string? Notes { get; set; }
    }

    private sealed class MonthRow
    {
        public DateOnly Competence { get; set; }
        public decimal Amount { get; set; }
    }
}
