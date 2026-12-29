using Dapper;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Rules;
using MonthlyFinance.Features.Persistence;

namespace MonthlyFinance.Features.MonthlyBills;

public class MonthReader : IMonthReader
{
    private readonly ISqlConnectionFactory _connections;

    public MonthReader(ISqlConnectionFactory connections)
    {
        _connections = connections;
    }

    public async Task<IReadOnlyList<MonthSummaryDto>> ListAsync(Guid userId, CancellationToken ct)
    {
        const string sql = """
            SELECT b.Competence, b.PlannedAmount, c.IsInvestment, ISNULL(SUM(p.Amount), 0) AS PaidAmount
            FROM MonthlyBills b
            JOIN UserBills u ON u.Id = b.UserBillId
            JOIN BillCategories c ON c.Id = u.BillCategoryId
            LEFT JOIN Payments p ON p.MonthlyBillId = b.Id
            WHERE b.UserId = @UserId
            GROUP BY b.Id, b.Competence, b.PlannedAmount, c.IsInvestment;
            SELECT Competence, Amount FROM Incomes WHERE UserId = @UserId;
            SELECT b.Competence, SUM(w.Amount) AS Amount
            FROM Withdrawals w
            JOIN MonthlyBills b ON b.Id = w.MonthlyBillId
            WHERE b.UserId = @UserId
            GROUP BY b.Competence;
            """;

        using var connection = _connections.CreateConnection();
        using var grid = await connection.QueryMultipleAsync(new CommandDefinition(sql, new { UserId = userId }, cancellationToken: ct));
        var bills = (await grid.ReadAsync<BillLine>()).ToList();
        var incomes = (await grid.ReadAsync<IncomeLine>()).ToList();
        var withdrawals = (await grid.ReadAsync<IncomeLine>()).ToList();

        return bills.Select(b => b.Competence).Distinct().OrderByDescending(c => c)
            .Select(competence => new MonthSummaryDto(competence, MonthTotals.Compute(
                bills.Where(b => b.Competence == competence).Select(b => new BillAmounts(b.PlannedAmount, b.PaidAmount, b.IsInvestment)),
                incomes.Where(i => i.Competence == competence).Select(i => new IncomeAmount(i.Amount)),
                withdrawals.Where(w => w.Competence == competence).Sum(w => w.Amount))))
            .ToList();
    }

    public async Task<MonthDetailDto?> GetAsync(Guid userId, DateOnly competence, DateOnly? latest, CancellationToken ct)
    {
        const string sql = """
            SELECT b.Id, b.UserBillId, u.Name, u.BillCategoryId, c.Name AS BillCategoryName, b.PlannedAmount, pb.PlannedAmount AS PreviousPlannedAmount, b.Notes, u.Notes AS UserBillNotes, u.DueDay, c.IsInvestment, u.Institution, u.RateText, u.IsOneOff
            FROM MonthlyBills b
            JOIN UserBills u ON u.Id = b.UserBillId
            JOIN BillCategories c ON c.Id = u.BillCategoryId
            LEFT JOIN MonthlyBills pb ON pb.UserId = b.UserId AND pb.UserBillId = b.UserBillId AND pb.Competence = DATEADD(MONTH, -1, b.Competence)
            WHERE b.UserId = @UserId AND b.Competence = @Competence
            ORDER BY c.SortOrder, u.Name;
            SELECT p.Id, p.MonthlyBillId, p.Amount, p.PaidAt, p.PaymentMethodId, m.Name AS PaymentMethodName, p.Notes
            FROM Payments p
            JOIN MonthlyBills b ON b.Id = p.MonthlyBillId
            JOIN PaymentMethods m ON m.Id = p.PaymentMethodId
            WHERE b.UserId = @UserId AND b.Competence = @Competence
            ORDER BY p.PaidAt, p.Id;
            SELECT w.Id, w.MonthlyBillId, w.Amount, w.Date, w.Notes
            FROM Withdrawals w
            JOIN MonthlyBills b ON b.Id = w.MonthlyBillId
            WHERE b.UserId = @UserId AND b.Competence = @Competence
            ORDER BY w.Date, w.Id;
            SELECT Id, Description, Amount
            FROM Incomes
            WHERE UserId = @UserId AND Competence = @Competence
            ORDER BY Id;
            """;

        using var connection = _connections.CreateConnection();
        using var grid = await connection.QueryMultipleAsync(new CommandDefinition(sql, new { UserId = userId, Competence = competence }, cancellationToken: ct));
        var rows = (await grid.ReadAsync<BillRow>()).ToList();
        var payments = (await grid.ReadAsync<PaymentRow>()).ToList();
        var withdrawals = (await grid.ReadAsync<WithdrawalRow>()).ToList();
        var incomes = (await grid.ReadAsync<IncomeDto>()).ToList();

        if (rows.Count == 0)
        {
            return null;
        }

        var bills = rows.Select(row => ToBill(row, competence, payments.Where(p => p.MonthlyBillId == row.Id).ToList(), withdrawals.Where(w => w.MonthlyBillId == row.Id).ToList())).ToList();
        var totals = MonthTotals.Compute(
            bills.Select(b => new BillAmounts(b.PlannedAmount, b.PaidAmount, b.IsInvestment)),
            incomes.Select(i => new IncomeAmount(i.Amount)),
            withdrawals.Sum(w => w.Amount));

        return new MonthDetailDto(competence, CompetenceRules.IsEditable(competence, latest), totals, bills, incomes);
    }

    private static MonthBillDto ToBill(BillRow row, DateOnly competence, List<PaymentRow> payments, List<WithdrawalRow> withdrawals)
    {
        var paid = payments.Sum(p => p.Amount);
        return new MonthBillDto(
            row.Id,
            row.UserBillId,
            row.Name,
            row.BillCategoryId,
            row.BillCategoryName,
            row.PlannedAmount,
            row.PreviousPlannedAmount,
            paid,
            BillStatusRules.Balance(row.PlannedAmount, paid),
            BillStatusRules.Surplus(row.PlannedAmount, paid, row.IsInvestment),
            BillStatusRules.StatusOf(row.PlannedAmount, paid, row.IsInvestment),
            row.Notes,
            row.UserBillNotes,
            CompetenceRules.DueDateOf(competence, row.DueDay),
            payments.Select(p => new PaymentDto(p.Id, p.Amount, p.PaidAt, p.PaymentMethodId, p.PaymentMethodName, p.Notes)).ToList(),
            row.IsInvestment,
            row.Institution,
            row.RateText,
            withdrawals.Select(w => new WithdrawalDto(w.Id, w.Amount, w.Date, w.Notes)).ToList(),
            row.IsOneOff);
    }

    private sealed class BillLine
    {
        public DateOnly Competence { get; set; }
        public decimal PlannedAmount { get; set; }
        public decimal PaidAmount { get; set; }
        public bool IsInvestment { get; set; }
    }

    private sealed class IncomeLine
    {
        public DateOnly Competence { get; set; }
        public decimal Amount { get; set; }
    }

    private sealed class BillRow
    {
        public Guid Id { get; set; }
        public Guid UserBillId { get; set; }
        public string Name { get; set; } = string.Empty;
        public int BillCategoryId { get; set; }
        public string BillCategoryName { get; set; } = string.Empty;
        public decimal PlannedAmount { get; set; }
        public decimal? PreviousPlannedAmount { get; set; }
        public string? Notes { get; set; }
        public string? UserBillNotes { get; set; }
        public int? DueDay { get; set; }
        public bool IsInvestment { get; set; }
        public string? Institution { get; set; }
        public string? RateText { get; set; }
        public bool IsOneOff { get; set; }
    }

    private sealed class WithdrawalRow
    {
        public Guid Id { get; set; }
        public Guid MonthlyBillId { get; set; }
        public decimal Amount { get; set; }
        public DateOnly Date { get; set; }
        public string? Notes { get; set; }
    }

    private sealed class PaymentRow
    {
        public Guid Id { get; set; }
        public Guid MonthlyBillId { get; set; }
        public decimal Amount { get; set; }
        public DateOnly PaidAt { get; set; }
        public int PaymentMethodId { get; set; }
        public string PaymentMethodName { get; set; } = string.Empty;
        public string? Notes { get; set; }
    }
}
