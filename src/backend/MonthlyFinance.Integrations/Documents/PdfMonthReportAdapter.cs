using MigraDoc.DocumentObjectModel;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Rules;
using MonthlyFinance.Features.Reports;

namespace MonthlyFinance.Integrations.Documents;

public class PdfMonthReportAdapter : IMonthReportPdfPort
{
    private const int MaxCategories = 6;

    private static readonly ParagraphAlignment Left = ParagraphAlignment.Left;
    private static readonly ParagraphAlignment Right = ParagraphAlignment.Right;

    public Task<byte[]> GenerateAsync(MonthReportModel model, CancellationToken ct)
    {
        return Task.FromResult(PdfDesign.Serialized(() => Generate(model)));
    }

    private static byte[] Generate(MonthReportModel model)
    {
        var month = model.Month;
        var title = PdfReportFormat.MonthTitle(month.Competence);
        var document = new Document();
        document.Info.Title = $"Resumo financeiro - {title}";
        document.Info.Subject = title;
        document.Info.Author = "Controle Financeiro";

        var section = PdfDesign.CreateSection(document, null, $"Gerado em {model.GeneratedAt:dd/MM/yyyy}", true);
        var palette = PdfPalette.Default;
        var pills = new PdfPills();
        pills.SetTopBand(palette.Accent);

        var chips = new[]
        {
            new PdfHeaderChip("Situação", month.IsEditable ? "Em edição" : "Encerrado", true),
            new PdfHeaderChip("Gerado em", model.GeneratedAt.ToString("dd/MM/yyyy HH:mm", PdfReportFormat.Culture), false)
        };
        PdfDocumentHeader.Add(section, "Resumo financeiro do mês", title, chips, pills, palette, true, 20, true);

        AddKpis(section, month, palette);
        AddComparison(section, model, palette);
        AddProgress(section, month.Totals, pills, palette);
        AddAllocation(section, month, pills, palette);
        AddCategories(section, month, pills, palette);

        section.AddPageBreak();
        AddBills(section, month, DateOnly.FromDateTime(model.GeneratedAt.DateTime), palette);
        AddInvestments(section, model, palette);
        AddIncomes(section, month, palette);

        var renderer = PdfDesign.CreateRenderer(document);
        renderer.PrepareRenderPages();
        pills.Paint(renderer);
        return PdfDesign.Save(renderer.PdfDocument);
    }

    private static decimal Balance(MonthTotalsDto totals)
    {
        return totals.IncomePlanned - totals.Planned - totals.InvestmentPlanned;
    }

    private static void AddKpis(Section section, MonthDetailDto month, PdfPalette palette)
    {
        var totals = month.Totals;
        var expenses = month.Bills.Where(b => !b.IsInvestment).ToList();
        var done = expenses.Count(b => b.Status is BillStatus.Paid or BillStatus.PaidWithInterest);
        var balance = Balance(totals);

        var gap = section.AddParagraph();
        gap.Format.Font.Size = Unit.FromPoint(1);
        gap.Format.SpaceAfter = Unit.FromPoint(10);

        var table = section.AddTable();
        table.Borders.Width = Unit.FromPoint(3);
        table.Borders.Color = Colors.White;
        table.Rows.LeftIndent = 0;
        table.LeftPadding = Unit.FromPoint(9);
        table.RightPadding = Unit.FromPoint(9);
        table.TopPadding = Unit.FromPoint(8);
        table.BottomPadding = Unit.FromPoint(8);
        for (var i = 0; i < 4; i++)
        {
            table.AddColumn(Unit.FromCentimeter(PdfDesign.UsableWidthCm / 4));
        }

        var row = table.AddRow();
        Kpi(row.Cells[0], "Receitas", PdfReportFormat.Money(totals.IncomePlanned), $"{month.Incomes.Count} receita(s) no mês", false, null, palette);
        Kpi(row.Cells[1], "Contas", PdfReportFormat.Money(totals.Planned), $"{done} de {expenses.Count} pagas", false, null, palette);
        Kpi(row.Cells[2], "Aportes", PdfReportFormat.Money(totals.InvestmentPlanned), $"Aportado {PdfReportFormat.Money(totals.Invested)}", false, null, palette);
        Kpi(row.Cells[3], "Saldo do mês", PdfReportFormat.Money(balance), "Total livre esperado", true, balance < 0m ? new Color(0xFF, 0xB4, 0xA8) : null, palette);
    }

    private static void Kpi(MigraDoc.DocumentObjectModel.Tables.Cell cell, string label, string value, string hint, bool featured, Color? valueColor, PdfPalette palette)
    {
        cell.Shading.Color = featured ? palette.Accent : PdfDesign.Soft;
        var secondary = featured ? PdfReportFormat.OnAccent : PdfDesign.Muted;

        var labelText = cell.AddParagraph(PdfDesign.Caps(label));
        labelText.Format.Font.Size = Unit.FromPoint(6.5);
        labelText.Format.Font.Bold = true;
        labelText.Format.Font.Color = secondary;

        var valueText = cell.AddParagraph(value);
        valueText.Format.Font.Size = Unit.FromPoint(14);
        valueText.Format.Font.Bold = true;
        valueText.Format.Font.Color = valueColor ?? (featured ? Colors.White : PdfDesign.Ink);
        valueText.Format.SpaceBefore = Unit.FromPoint(3);

        var hintText = cell.AddParagraph(hint);
        hintText.Format.Font.Size = Unit.FromPoint(7);
        hintText.Format.Font.Color = secondary;
        hintText.Format.SpaceBefore = Unit.FromPoint(2);
    }

    private static void AddComparison(Section section, MonthReportModel model, PdfPalette palette)
    {
        var previous = model.Previous;
        if (previous is null)
        {
            return;
        }

        var previousName = PdfReportFormat.MonthTitle(previous.Competence);
        PdfSectionHeading.AddToSection(section, $"Em relação a {previousName}", palette);

        var current = model.Month.Totals;
        var before = previous.Totals;
        ParagraphAlignment[] totalAligns = { Left, Right, Right, Right };
        var totals = PdfReportTables.Create(section, 5.4, 3.6, 3.6, 4.8);
        PdfReportTables.Header(totals, new[] { "Totais", MonthName(previous.Competence), MonthName(model.Month.Competence), "Variação" }, totalAligns);
        TotalRow(totals, "Receitas", before.IncomePlanned, current.IncomePlanned, true, totalAligns);
        TotalRow(totals, "Contas", before.Planned, current.Planned, false, totalAligns);
        TotalRow(totals, "Aportes", before.InvestmentPlanned, current.InvestmentPlanned, true, totalAligns);
        TotalRow(totals, "Saldo do mês", Balance(before), Balance(current), true, totalAligns);

        var changes = BillChanges(model.Month, previous, out var truncated);
        var title = section.AddParagraph("O que mudou nas contas");
        title.Format.Font.Size = Unit.FromPoint(8);
        title.Format.Font.Bold = true;
        title.Format.SpaceBefore = Unit.FromPoint(9);
        title.Format.SpaceAfter = Unit.FromPoint(2);
        title.Format.KeepWithNext = true;

        if (changes.Count == 0)
        {
            AddNote(section, $"Nenhuma conta mudou mais de {PdfReportFormat.Money(MinimumChange)} em relação a {previousName}.");
            return;
        }

        ParagraphAlignment[] aligns = { Left, Left, Right, Right, Right };
        var table = PdfReportTables.Create(section, 5.0, 3.8, 2.4, 2.4, 3.8);
        PdfReportTables.Header(table, new[] { "Conta", "Motivo", MonthName(previous.Competence), MonthName(model.Month.Competence), "Variação" }, aligns);
        foreach (var change in changes)
        {
            var color = change.Delta > 0m ? PdfReportFormat.Negative : PdfReportFormat.Positive;
            var variation = change.Previous is > 0m && change.Current is not null
                ? $"{PdfReportFormat.SignedMoney(change.Delta)}  ·  {PdfReportFormat.SignedPercent(change.Delta / change.Previous.Value * 100m)}"
                : PdfReportFormat.SignedMoney(change.Delta);
            PdfReportTables.Body(
                table,
                new[] { change.Name, change.Reason, change.Previous is null ? "-" : PdfReportFormat.Money(change.Previous.Value), change.Current is null ? "-" : PdfReportFormat.Money(change.Current.Value), variation },
                aligns,
                new Color?[] { null, color, PdfDesign.Muted, PdfDesign.Muted, color });
        }

        var currentName = PdfReportFormat.MonthTitle(model.Month.Competence);
        var notes = new List<string>();
        if (changes.Any(c => c.Reason == "Não veio para o mês"))
        {
            notes.Add($"\"Não veio para o mês\": estava em {previousName} e não foi levada para {currentName}.");
        }

        if (changes.Any(c => c.Reason == "Nova neste mês"))
        {
            notes.Add($"\"Nova neste mês\": não existia em {previousName}.");
        }

        if (changes.Any(c => c.Reason.StartsWith("Avulsa", StringComparison.Ordinal)))
        {
            notes.Add("\"Avulsa\": conta lançada só em um mês, não se repete.");
        }

        if (truncated)
        {
            notes.Add("Mostrando as maiores variações de cada tipo.");
        }

        if (notes.Count > 0)
        {
            AddNote(section, string.Join("  ", notes)).Format.Font.Size = Unit.FromPoint(7);
        }
    }

    private const decimal MinimumChange = 10m;
    private const int MaxChangesPerKind = 5;
    private const int MaxNewOrRemoved = 3;

    private sealed record BillChange(string Name, string Reason, decimal? Previous, decimal? Current, decimal Delta);

    private static List<BillChange> BillChanges(MonthDetailDto month, MonthDetailDto previous, out bool truncated)
    {
        var now = new Dictionary<Guid, MonthBillDto>();
        foreach (var bill in month.Bills.Where(b => !b.IsInvestment))
        {
            now.TryAdd(bill.UserBillId, bill);
        }

        var before = new Dictionary<Guid, MonthBillDto>();
        foreach (var bill in previous.Bills.Where(b => !b.IsInvestment))
        {
            before.TryAdd(bill.UserBillId, bill);
        }

        var moved = now.Values
            .Where(b => before.ContainsKey(b.UserBillId))
            .Select(b => new BillChange(b.Name, string.Empty, before[b.UserBillId].PlannedAmount, b.PlannedAmount, b.PlannedAmount - before[b.UserBillId].PlannedAmount))
            .Where(c => Math.Abs(c.Delta) >= MinimumChange)
            .ToList();
        var up = moved.Where(c => c.Delta > 0m).OrderByDescending(c => c.Delta).ToList();
        var down = moved.Where(c => c.Delta < 0m).OrderBy(c => c.Delta).ToList();
        var added = now.Values.Where(b => !before.ContainsKey(b.UserBillId) && b.PlannedAmount > 0m).OrderByDescending(b => b.PlannedAmount).ToList();
        var removed = before.Values.Where(b => !now.ContainsKey(b.UserBillId) && b.PlannedAmount > 0m).OrderByDescending(b => b.PlannedAmount).ToList();
        truncated = up.Count > MaxChangesPerKind || down.Count > MaxChangesPerKind || added.Count > MaxNewOrRemoved || removed.Count > MaxNewOrRemoved;

        var result = new List<BillChange>();
        result.AddRange(up.Take(MaxChangesPerKind).Select(c => c with { Reason = "Aumentou" }));
        result.AddRange(down.Take(MaxChangesPerKind).Select(c => c with { Reason = "Diminuiu" }));
        result.AddRange(added.Take(MaxNewOrRemoved).Select(b => new BillChange(b.Name, b.IsOneOff ? "Avulsa neste mês" : "Nova neste mês", null, b.PlannedAmount, b.PlannedAmount)));
        result.AddRange(removed.Take(MaxNewOrRemoved).Select(b => new BillChange(b.Name, b.IsOneOff ? "Avulsa do mês anterior" : "Não veio para o mês", b.PlannedAmount, null, -b.PlannedAmount)));
        return result;
    }

    private static string MonthName(DateOnly competence)
    {
        var text = competence.ToString("MMMM", PdfReportFormat.Culture);
        return char.ToUpper(text[0], PdfReportFormat.Culture) + text[1..];
    }

    private static void TotalRow(MigraDoc.DocumentObjectModel.Tables.Table table, string label, decimal before, decimal now, bool increaseIsGood, IReadOnlyList<ParagraphAlignment> aligns)
    {
        var delta = now - before;
        Color color = PdfDesign.Muted;
        var variation = "sem variação";
        if (delta != 0m)
        {
            color = (delta > 0m) == increaseIsGood ? PdfReportFormat.Positive : PdfReportFormat.Negative;
            variation = PdfReportFormat.SignedMoney(delta);
            if (before > 0m)
            {
                variation += $"  ·  {PdfReportFormat.SignedPercent(delta / before * 100m)}";
            }
        }

        PdfReportTables.Body(
            table,
            new[] { label, PdfReportFormat.Money(before), PdfReportFormat.Money(now), variation },
            aligns,
            new Color?[] { null, PdfDesign.Muted, null, color });
    }

    private static void AddProgress(Section section, MonthTotalsDto totals, PdfPills pills, PdfPalette palette)
    {
        PdfSectionHeading.AddToSection(section, "Andamento dos pagamentos", palette);
        var percent = totals.Planned > 0m ? Math.Min(100m, totals.Paid / totals.Planned * 100m) : 0m;
        var line = section.AddParagraph();
        line.Format.TabStops.AddTabStop(Unit.FromCentimeter(PdfDesign.UsableWidthCm), TabAlignment.Right);
        line.Format.SpaceAfter = Unit.FromPoint(4);
        var paid = line.AddFormattedText(PdfReportFormat.Money(totals.Paid), TextFormat.Bold);
        paid.Font.Size = Unit.FromPoint(9);
        line.AddFormattedText($" pagos de {PdfReportFormat.Money(totals.Planned)} ({PdfReportFormat.Percent(percent)})").Font.Size = Unit.FromPoint(8.5);
        line.AddTab();
        line.AddFormattedText("Falta pagar ").Font.Size = Unit.FromPoint(8.5);
        line.AddFormattedText(PdfReportFormat.Money(totals.Due), TextFormat.Bold).Font.Size = Unit.FromPoint(9);

        Reserve(section, pills, PdfReportCharts.ProgressHeightPoints, 0, PdfReportCharts.Progress(totals.Paid, totals.Planned, palette));
    }

    private static void AddAllocation(Section section, MonthDetailDto month, PdfPills pills, PdfPalette palette)
    {
        PdfSectionHeading.AddToSection(section, "Para onde vai a renda", palette);
        var totals = month.Totals;
        if (totals.IncomePlanned <= 0m && totals.Planned + totals.InvestmentPlanned <= 0m)
        {
            AddNote(section, "Sem receitas nem contas neste mês.");
            return;
        }

        Reserve(section, pills, PdfReportCharts.AllocationHeightPoints, 4, PdfReportCharts.Allocation(totals.IncomePlanned, totals.Planned, totals.InvestmentPlanned, palette));
    }

    private static void AddCategories(Section section, MonthDetailDto month, PdfPills pills, PdfPalette palette)
    {
        PdfSectionHeading.AddToSection(section, "Contas por categoria", palette);
        var groups = month.Bills
            .Where(b => !b.IsInvestment)
            .GroupBy(b => b.BillCategoryName)
            .Select(g => new CategoryBar(g.Key, g.Sum(b => b.PlannedAmount), g.Sum(b => b.PaidAmount)))
            .Where(c => c.Planned > 0m)
            .OrderByDescending(c => c.Planned)
            .ToList();
        if (groups.Count == 0)
        {
            AddNote(section, "Sem contas neste mês.");
            return;
        }

        var rows = groups.Take(MaxCategories).ToList();
        var rest = groups.Skip(MaxCategories).ToList();
        if (rest.Count > 0)
        {
            rows.Add(new CategoryBar($"Outras ({rest.Count})", rest.Sum(c => c.Planned), rest.Sum(c => c.Paid)));
        }

        Reserve(section, pills, PdfReportCharts.CategoriesHeightPoints, 2, PdfReportCharts.Categories(rows, palette));
    }

    private static void AddBills(Section section, MonthDetailDto month, DateOnly today, PdfPalette palette)
    {
        var heading = PdfSectionHeading.AddToSection(section, "Detalhe das contas", palette);
        heading.Format.SpaceBefore = Unit.FromPoint(0);

        var bills = month.Bills
            .Where(b => !b.IsInvestment)
            .OrderBy(b => StatusOrder(b.Status))
            .ThenBy(b => b.DueDate ?? DateOnly.MaxValue)
            .ThenBy(b => b.Name, StringComparer.CurrentCultureIgnoreCase)
            .ToList();
        if (bills.Count == 0)
        {
            AddNote(section, "Sem contas neste mês.");
            return;
        }

        ParagraphAlignment[] aligns = { Left, Left, Left, Right, Right, Left };
        var table = PdfReportTables.Create(section, 5.9, 3.6, 1.5, 2.3, 2.3, 1.8);
        PdfReportTables.Header(table, new[] { "Conta", "Categoria", "Venc.", "Previsto", "Pago", "Situação" }, aligns);
        foreach (var bill in bills)
        {
            var (label, color) = StatusStyle(bill.Status, bill.DueDate is not null && bill.DueDate < today, palette);
            PdfReportTables.Body(
                table,
                new[] { bill.Name, bill.BillCategoryName, PdfReportFormat.Day(bill.DueDate), PdfReportFormat.Money(bill.PlannedAmount), PdfReportFormat.Money(bill.PaidAmount), label },
                aligns,
                new Color?[] { null, PdfDesign.Muted, PdfDesign.Muted, null, null, color });
        }

        PdfReportTables.Body(
            table,
            new[] { "Total", string.Empty, string.Empty, PdfReportFormat.Money(bills.Sum(b => b.PlannedAmount)), PdfReportFormat.Money(bills.Sum(b => b.PaidAmount)), string.Empty },
            aligns,
            null,
            true);
    }

    private static int StatusOrder(BillStatus status)
    {
        return status switch
        {
            BillStatus.Pending => 0,
            BillStatus.Partial => 1,
            _ => 2
        };
    }

    private static (string Label, Color Color) StatusStyle(BillStatus status, bool overdue, PdfPalette palette)
    {
        if (overdue && (status == BillStatus.Pending || status == BillStatus.Partial))
        {
            return ("Atrasada", PdfReportFormat.Negative);
        }

        return status switch
        {
            BillStatus.Pending => ("A pagar", PdfDesign.Muted),
            BillStatus.Partial => ("Parcial", palette.Accent),
            _ => ("Paga", PdfReportFormat.Positive)
        };
    }

    private static void AddInvestments(Section section, MonthReportModel model, PdfPalette palette)
    {
        var contributions = model.Month.Bills.Where(b => b.IsInvestment).OrderBy(b => b.Name, StringComparer.CurrentCultureIgnoreCase).ToList();
        var summary = model.Investments;
        var hasSummary = summary is not null && summary.Total > 0m;
        if (contributions.Count == 0 && !hasSummary)
        {
            return;
        }

        PdfSectionHeading.AddToSection(section, "Investimentos", palette);
        if (contributions.Count > 0)
        {
            ParagraphAlignment[] aligns = { Left, Left, Left, Right, Right };
            var table = PdfReportTables.Create(section, 5.6, 4.0, 3.2, 2.3, 2.3);
            PdfReportTables.Header(table, new[] { "Aplicação", "Instituição", "Taxa", "Previsto", "Aportado" }, aligns);
            foreach (var bill in contributions)
            {
                PdfReportTables.Body(
                    table,
                    new[] { bill.Name, bill.Institution ?? "-", bill.RateText ?? "-", PdfReportFormat.Money(bill.PlannedAmount), PdfReportFormat.Money(bill.PaidAmount) },
                    aligns,
                    new Color?[] { null, PdfDesign.Muted, PdfDesign.Muted, null, null });
            }
        }

        var withdrawn = model.Month.Totals.Withdrawn;
        if (withdrawn > 0m)
        {
            AddNote(section, $"Resgates no mês: {PdfReportFormat.Money(withdrawn)}.");
        }

        if (!hasSummary)
        {
            return;
        }

        var line = $"Total investido: {PdfReportFormat.Money(summary!.Total)}  ·  aportado no ano: {PdfReportFormat.Money(summary.ContributedThisYear)}  ·  média mensal: {PdfReportFormat.Money(summary.MonthlyAverage)}";
        var paragraph = AddNote(section, line);
        paragraph.Format.Font.Bold = true;
        paragraph.Format.Font.Color = PdfDesign.Ink;
        if (summary.ByInstitution.Count > 0)
        {
            AddNote(section, "Por instituição: " + string.Join("  ·  ", summary.ByInstitution.Select(i => $"{i.Institution} {PdfReportFormat.Money(i.Total)}")));
        }
    }

    private static void AddIncomes(Section section, MonthDetailDto month, PdfPalette palette)
    {
        if (month.Incomes.Count == 0)
        {
            return;
        }

        PdfSectionHeading.AddToSection(section, "Receitas", palette);
        ParagraphAlignment[] aligns = { Left, Right };
        var table = PdfReportTables.Create(section, 12.2, 5.2);
        PdfReportTables.Header(table, new[] { "Descrição", "Valor" }, aligns);
        foreach (var income in month.Incomes)
        {
            PdfReportTables.Body(table, new[] { income.Description, PdfReportFormat.Money(income.Amount) }, aligns);
        }

        PdfReportTables.Body(table, new[] { "Total", PdfReportFormat.Money(month.Incomes.Sum(i => i.Amount)) }, aligns, null, true);
    }

    private static Paragraph AddNote(Section section, string text)
    {
        var paragraph = section.AddParagraph(text);
        paragraph.Format.Font.Size = Unit.FromPoint(8);
        paragraph.Format.Font.Color = PdfDesign.Muted;
        paragraph.Format.SpaceBefore = Unit.FromPoint(5);
        return paragraph;
    }

    private static void Reserve(Section section, PdfPills pills, double heightPoints, double spaceBefore, Action<PdfSharp.Drawing.XGraphics, PdfSharp.Drawing.XRect> draw)
    {
        var paragraph = section.AddParagraph();
        paragraph.Format.Font.Size = Unit.FromPoint(1);
        paragraph.Format.LineSpacingRule = LineSpacingRule.Exactly;
        paragraph.Format.LineSpacing = Unit.FromPoint(heightPoints);
        paragraph.Format.SpaceBefore = Unit.FromPoint(spaceBefore);
        paragraph.Format.KeepTogether = true;
        paragraph.AddText(" ");
        pills.AddCanvas(paragraph, draw);
    }
}
