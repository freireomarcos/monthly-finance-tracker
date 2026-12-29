using PdfSharp.Drawing;

namespace MonthlyFinance.Integrations.Documents;

internal sealed record CategoryBar(string Name, decimal Planned, decimal Paid);

/// <summary>Graficos simples desenhados direto no PDF, dentro das areas reservadas com <see cref="PdfPills.AddCanvas"/>.</summary>
internal static class PdfReportCharts
{
    private const double PointsPerCentimeter = 28.3465;
    public const double CategoriesHeightPoints = 170;
    private const double LegendPoints = 16;
    public const double ProgressHeightPoints = 8;
    public const double AllocationHeightPoints = 46;

    private static XFont Font(double size, bool bold = false)
    {
        return new XFont(InterFontResolver.FamilyInter, size, bold ? XFontStyle.Bold : XFontStyle.Regular);
    }

    private static XSolidBrush Brush(MigraDoc.DocumentObjectModel.Color color)
    {
        return new XSolidBrush(PdfPills.ToColor(color));
    }

    public static Action<XGraphics, XRect> Progress(decimal paid, decimal planned, PdfPalette palette)
    {
        return (g, r) =>
        {
            g.DrawRoundedRectangle(Brush(PdfDesign.Line), r.X, r.Y, r.Width, ProgressHeightPoints, ProgressHeightPoints, ProgressHeightPoints);
            if (planned <= 0m || paid <= 0m)
            {
                return;
            }

            var fraction = Math.Min(1.0, (double)(paid / planned));
            var width = Math.Max(ProgressHeightPoints, r.Width * fraction);
            g.DrawRoundedRectangle(Brush(PdfReportFormat.Positive), r.X, r.Y, width, ProgressHeightPoints, ProgressHeightPoints, ProgressHeightPoints);
        };
    }

    public static Action<XGraphics, XRect> Allocation(decimal income, decimal bills, decimal investments, PdfPalette palette)
    {
        return (g, r) =>
        {
            var spent = bills + investments;
            var total = Math.Max(income, spent);
            if (total <= 0m)
            {
                return;
            }

            const double barHeight = 10;
            var left = income - spent;
            var x = r.X;
            void Segment(decimal value, MigraDoc.DocumentObjectModel.Color color)
            {
                if (value <= 0m)
                {
                    return;
                }

                var width = r.Width * (double)(value / total);
                g.DrawRectangle(Brush(color), x, r.Y, width, barHeight);
                x += width;
            }

            Segment(bills, palette.Accent);
            Segment(investments, PdfReportFormat.Teal);
            Segment(left, palette.AccentBorder);

            if (left < 0m && income > 0m)
            {
                var mark = r.X + r.Width * (double)(income / total);
                g.DrawLine(new XPen(PdfPills.ToColor(PdfReportFormat.Negative), 1.4), mark, r.Y - 3, mark, r.Y + barHeight + 3);
            }

            var items = new List<(string Label, decimal Value, MigraDoc.DocumentObjectModel.Color Color)>
            {
                ("Contas", bills, palette.Accent),
                ("Aportes", investments, PdfReportFormat.Teal),
                (left >= 0m ? "Sobra" : "Falta", Math.Abs(left), left >= 0m ? palette.AccentBorder : PdfReportFormat.Negative)
            };
            var column = r.Width / items.Count;
            for (var i = 0; i < items.Count; i++)
            {
                var cx = r.X + i * column;
                var top = r.Y + barHeight + 9;
                g.DrawRectangle(Brush(items[i].Color), cx, top + 2, 6, 6);
                g.DrawString(items[i].Label, Font(7.5), Brush(PdfDesign.Muted), new XRect(cx + 10, top, column - 10, 10), XStringFormats.TopLeft);
                var share = income > 0m ? $"  ·  {PdfReportFormat.Percent(items[i].Value / income * 100m)} da renda" : string.Empty;
                g.DrawString(PdfReportFormat.Money(items[i].Value) + share, Font(8.5, true), Brush(PdfDesign.Ink), new XRect(cx + 10, top + 11, column - 10, 12), XStringFormats.TopLeft);
            }
        };
    }

    public static Action<XGraphics, XRect> Categories(IReadOnlyList<CategoryBar> rows, PdfPalette palette)
    {
        return (g, r) =>
        {
            var maxPlanned = rows.Count == 0 ? 0m : rows.Max(row => row.Planned);
            if (maxPlanned <= 0m)
            {
                return;
            }

            DrawLegend(g, r, palette);

            const double axisWidth = 38;
            const double valueRoom = 14;
            const double labelRoom = 24;
            var plotLeft = r.X + axisWidth;
            var plotRight = r.Right;
            var plotTop = r.Y + LegendPoints + valueRoom;
            var plotBottom = r.Bottom - labelRoom;
            var plotHeight = plotBottom - plotTop;

            var step = NiceStep((double)maxPlanned / 4);
            var top = Math.Ceiling((double)maxPlanned / step) * step;
            var gridPen = new XPen(PdfPills.ToColor(PdfDesign.Line), 0.5);
            for (var value = 0.0; value <= top + 0.001; value += step)
            {
                var y = plotBottom - plotHeight * (value / top);
                g.DrawLine(gridPen, plotLeft, y, plotRight, y);
                g.DrawString(((decimal)value).ToString("N0", PdfReportFormat.Culture), Font(6.5), Brush(PdfDesign.Muted), new XRect(r.X, y - 5, axisWidth - 6, 10), XStringFormats.CenterRight);
            }

            var slot = (plotRight - plotLeft) / rows.Count;
            var barWidth = Math.Min(slot * 0.5, 30);
            for (var i = 0; i < rows.Count; i++)
            {
                var row = rows[i];
                var x = plotLeft + i * slot + (slot - barWidth) / 2;
                var height = plotHeight * (double)row.Planned / top;
                var barTop = plotBottom - height;
                g.DrawRectangle(Brush(palette.AccentBorder), x, barTop, barWidth, height);
                if (row.Paid > 0m)
                {
                    var paidHeight = plotHeight * (double)Math.Min(row.Paid, row.Planned) / top;
                    g.DrawRectangle(Brush(palette.Accent), x, plotBottom - paidHeight, barWidth, paidHeight);
                }

                g.DrawString(PdfReportFormat.Money(row.Planned), Font(7, true), Brush(PdfDesign.Ink), new XRect(x - slot / 2 + barWidth / 2, barTop - 12, slot, 11), XStringFormats.Center);
                var lines = Wrap(row.Name, 7, (slot - 4) / PointsPerCentimeter);
                for (var line = 0; line < lines.Count; line++)
                {
                    g.DrawString(lines[line], Font(7), Brush(PdfDesign.Ink), new XRect(x - slot / 2 + barWidth / 2, plotBottom + 4 + line * 9, slot, 9), XStringFormats.Center);
                }
            }

            g.DrawLine(new XPen(PdfPills.ToColor(PdfDesign.Muted), 0.7), plotLeft, plotBottom, plotRight, plotBottom);
        };
    }

    private static void DrawLegend(XGraphics g, XRect r, PdfPalette palette)
    {
        var x = r.X;
        foreach (var (label, color) in new[] { ("Previsto", palette.AccentBorder), ("Já pago", palette.Accent) })
        {
            g.DrawRectangle(Brush(color), x, r.Y + 3, 7, 7);
            g.DrawString(label, Font(7), Brush(PdfDesign.Muted), new XRect(x + 11, r.Y, 60, 13), XStringFormats.CenterLeft);
            x += 62;
        }
    }

    private static double NiceStep(double raw)
    {
        var magnitude = Math.Pow(10, Math.Floor(Math.Log10(raw)));
        foreach (var factor in new[] { 1.0, 2.0, 2.5, 5.0, 10.0 })
        {
            if (raw <= factor * magnitude)
            {
                return factor * magnitude;
            }
        }

        return 10 * magnitude;
    }

    private static List<string> Wrap(string text, double size, double widthCm)
    {
        if (PdfTextMeasure.WidthCm(text, size, false) <= widthCm)
        {
            return new List<string> { text };
        }

        var words = text.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var first = words[0];
        var used = 1;
        while (used < words.Length - 0 && PdfTextMeasure.WidthCm(first + " " + words[used], size, false) <= widthCm)
        {
            first += " " + words[used];
            used++;
        }

        var rest = string.Join(' ', words.Skip(used));
        var result = new List<string> { PdfTextMeasure.Ellipsize(first, size, false, widthCm) };
        if (rest.Length > 0)
        {
            result.Add(PdfTextMeasure.Ellipsize(rest, size, false, widthCm));
        }

        return result;
    }
}
