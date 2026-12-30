using System.Runtime.CompilerServices;
using System.Text;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Rules;
using MonthlyFinance.Features.Reports;
using MonthlyFinance.Integrations.Documents;
using PdfSharp.Fonts;
using PdfSharp.Pdf.IO;

namespace MonthlyFinance.Tests.Smoke;

public class MonthReportPdfTests
{
    private const string OutputVariable = "MONTHLY_REPORT_PDF_OUT";
    private static readonly DateOnly Jan = new(2027, 1, 1);

    [ModuleInitializer]
    internal static void InitializeFonts()
    {
        Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);
        GlobalFontSettings.FontResolver = new InterFontResolver();
    }

    private static readonly Dictionary<string, int> CategoryIds = new() { ["Moradia"] = 1, ["Contas de consumo"] = 2, ["Cartão de crédito"] = 3, ["Alimentação"] = 6, ["Investimentos"] = 13 };

    private static Guid IdOf(string name)
    {
        return new Guid(System.Security.Cryptography.MD5.HashData(Encoding.UTF8.GetBytes(name)));
    }

    private static MonthBillDto Bill(string name, string category, decimal planned, decimal paid, DateOnly? due, bool investment = false, string? institution = null, bool oneOff = false)
    {
        var status = BillStatusRules.StatusOf(planned, paid, investment);
        return new MonthBillDto(
            Guid.NewGuid(),
            IdOf(name),
            name,
            CategoryIds[category],
            category,
            planned,
            null,
            paid,
            BillStatusRules.Balance(planned, paid),
            BillStatusRules.Surplus(planned, paid, investment),
            status,
            null,
            null,
            due,
            Array.Empty<PaymentDto>(),
            investment,
            institution,
            investment ? "110% do CDI" : null,
            Array.Empty<WithdrawalDto>(),
            oneOff);
    }

    private static MonthReportModel Model(bool withData = true)
    {
        var bills = withData
            ? new List<MonthBillDto>
            {
                Bill("Aluguel", "Moradia", 2400m, 2400m, new DateOnly(2027, 1, 5)),
                Bill("Condomínio", "Moradia", 520m, 520m, new DateOnly(2027, 1, 8)),
                Bill("Energia elétrica", "Contas de consumo", 310m, 0m, new DateOnly(2027, 1, 15)),
                Bill("Cartão de crédito", "Cartão de crédito", 2150m, 800m, new DateOnly(2027, 1, 25)),
                Bill("Supermercado", "Alimentação", 1600m, 0m, null),
                Bill("Conserto do carro", "Moradia", 850m, 0m, new DateOnly(2027, 1, 20), false, null, true),
                Bill("Reserva", "Investimentos", 500m, 500m, new DateOnly(2027, 1, 10), true, "Pic Pay")
            }
            : new List<MonthBillDto>();
        var incomes = withData ? new[] { new IncomeDto(Guid.NewGuid(), "Salário", 9800m), new IncomeDto(Guid.NewGuid(), "Projeto freelance", 3200m) } : Array.Empty<IncomeDto>();
        var totals = MonthTotals.Compute(bills.Select(b => new BillAmounts(b.PlannedAmount, b.PaidAmount, b.IsInvestment)), incomes.Select(i => new IncomeAmount(i.Amount)), 100m);
        var detail = new MonthDetailDto(Jan, true, totals, bills, incomes);
        MonthDetailDto? previous = null;
        var timeline = new List<MonthSummaryDto>();
        var history = new List<MonthDetailDto>();
        if (withData)
        {
            var before = new List<MonthBillDto>
            {
                Bill("Aluguel", "Moradia", 2400m, 2400m, null),
                Bill("Energia elétrica", "Contas de consumo", 250m, 250m, null),
                Bill("Cartão de crédito", "Cartão de crédito", 1800m, 1800m, null),
                Bill("Supermercado", "Alimentação", 1800m, 1800m, null),
                Bill("Internet", "Contas de consumo", 120m, 120m, null),
                Bill("Reserva", "Investimentos", 400m, 400m, null, true, "Pic Pay")
            };
            var beforeTotals = MonthTotals.Compute(before.Select(b => new BillAmounts(b.PlannedAmount, b.PaidAmount, b.IsInvestment)), new[] { new IncomeAmount(12000m) });
            previous = new MonthDetailDto(Jan.AddMonths(-1), false, beforeTotals, before, new[] { new IncomeDto(Guid.NewGuid(), "Salário", 12000m) });

            for (var offset = 5; offset >= 2; offset--)
            {
                var factor = 0.9m + 0.025m * (5 - offset);
                var older = before.Select(x => Bill(x.Name, x.BillCategoryName, Math.Round(x.PlannedAmount * factor, 2), Math.Round(x.PlannedAmount * factor, 2), null, x.IsInvestment, x.Institution)).ToList();
                var olderTotals = MonthTotals.Compute(older.Select(x => new BillAmounts(x.PlannedAmount, x.PaidAmount, x.IsInvestment)), new[] { new IncomeAmount(11000m + 300m * (5 - offset)) });
                var olderMonth = new MonthDetailDto(Jan.AddMonths(-offset), false, olderTotals, older, Array.Empty<IncomeDto>());
                history.Add(olderMonth);
                timeline.Add(new MonthSummaryDto(olderMonth.Competence, olderTotals));
            }

            history.Add(previous);
            history.Add(detail);
            timeline.Add(new MonthSummaryDto(previous.Competence, beforeTotals));
            timeline.Add(new MonthSummaryDto(Jan, totals));
        }

        var reserve = Guid.NewGuid();
        var openings = new[] { new OpeningDto(Guid.NewGuid(), "Poupança", "Pic Pay", null, 6000m, Jan.AddMonths(-8), null) };
        var lines = new[]
        {
            new InvestmentLine(reserve, "Reserva", "Pic Pay", "110% do CDI", true, 4000m, 500m, null),
            new InvestmentLine(Guid.NewGuid(), "CDB", "C6 Bank", "100% do CDI", true, 1500m, 0m, null)
        };
        var investments = withData ? InvestmentRules.Summarize(lines, new[] { new MonthContribution(Jan, 500m) }, Jan, 13000m, openings) : null;
        return new MonthReportModel(detail, previous, investments, new DateTimeOffset(2027, 1, 10, 9, 30, 0, TimeSpan.FromHours(-3)), withData ? timeline : null, withData ? history : null);
    }

    private static async Task<byte[]> Generate(MonthReportModel model)
    {
        var bytes = await new PdfMonthReportAdapter().GenerateAsync(model, CancellationToken.None);
        var output = Environment.GetEnvironmentVariable(OutputVariable);
        if (!string.IsNullOrWhiteSpace(output))
        {
            await File.WriteAllBytesAsync(output, bytes);
        }

        return bytes;
    }

    [Fact]
    public async Task Report_is_a_valid_pdf_with_summary_and_detail_pages()
    {
        var bytes = await Generate(Model());

        Assert.Equal("%PDF", Encoding.ASCII.GetString(bytes, 0, 4));
        using var stream = new MemoryStream(bytes);
        using var document = PdfReader.Open(stream, PdfDocumentOpenMode.ReadOnly);
        Assert.True(document.PageCount >= 2);
        Assert.Contains("Janeiro 2027", document.Info.Title);
    }

    [Fact]
    public void Report_file_name_has_month_user_and_timestamp()
    {
        var name = ReportsHandler.FileNameOf(Jan, "Marcos Aurélio Freire", new DateTimeOffset(2027, 1, 10, 9, 30, 5, TimeSpan.FromHours(-3)));

        Assert.Equal("resumo_janeiro_2027_marcos_aurelio_freire_20270110_093005.pdf", name);
    }

    [Fact]
    public async Task Report_of_an_empty_month_still_renders()
    {
        var bytes = await Generate(Model(false));

        using var stream = new MemoryStream(bytes);
        using var document = PdfReader.Open(stream, PdfDocumentOpenMode.ReadOnly);
        Assert.True(document.PageCount >= 1);
    }
}
