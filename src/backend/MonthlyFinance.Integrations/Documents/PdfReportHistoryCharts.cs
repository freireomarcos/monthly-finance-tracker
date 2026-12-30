using MigraDoc.DocumentObjectModel;
using PdfSharp.Drawing;
using static MonthlyFinance.Integrations.Documents.PdfDraw;

namespace MonthlyFinance.Integrations.Documents;

internal sealed record ShareSlice(string Name, decimal Value, Color Color);

internal sealed record MonthStack(string Label, IReadOnlyList<decimal> Values);

internal sealed record CommitmentPoint(string Label, decimal? Percent, bool Projected);

internal sealed record TrendPoint(string Label, decimal Value, bool Projected);

/// <summary>Graficos de varios meses do PDF (mesmas ideias da tela de graficos), desenhados direto no PDF e em pares lado a lado.</summary>
internal static class PdfReportHistoryCharts
{
    public const double RowHeightPoints = 205;
    public const double HeaderHeightPoints = 27;
    private const double GapPoints = 18;
    private const decimal WarnLimit = 60m;
    private const decimal HighLimit = 80m;

    private static readonly Color Amber = new(0xB4, 0x8A, 0x28);

    public static Action<XGraphics, XRect> Pair(Action<XGraphics, XRect> left, Action<XGraphics, XRect> right)
    {
        return (g, r) =>
        {
            var width = (r.Width - GapPoints) / 2;
            left(g, new XRect(r.X, r.Y, width, r.Height));
            right(g, new XRect(r.X + width + GapPoints, r.Y, width, r.Height));
        };
    }

    public static Action<XGraphics, XRect> Titled(string title, string about, Action<XGraphics, XRect> inner)
    {
        return (g, r) => inner(g, Header(g, r, title, about));
    }

    private static XRect Header(XGraphics g, XRect r, string title, string about)
    {
        g.DrawString(title, Font(8, true), Brush(PdfDesign.Ink), new XRect(r.X, r.Y, r.Width, 11), XStringFormats.TopLeft);
        g.DrawString(about, Font(6.5), Brush(PdfDesign.Muted), new XRect(r.X, r.Y + 11, r.Width, 9), XStringFormats.TopLeft);
        return new XRect(r.X, r.Y + HeaderHeightPoints, r.Width, r.Height - HeaderHeightPoints);
    }

    private static bool Empty(XGraphics g, XRect body, bool isEmpty, string message = "Sem dados.")
    {
        if (isEmpty)
        {
            g.DrawString(message, Font(7.5), Brush(PdfDesign.Muted), body, XStringFormats.TopLeft);
        }

        return isEmpty;
    }

    private static XRect PlotArea(XRect area, double axisWidth = 34, double labelRoom = 14, double topRoom = 10)
    {
        return new XRect(area.X + axisWidth, area.Y + topRoom, area.Width - axisWidth - 4, area.Height - labelRoom - topRoom);
    }

    private static void DrawMonthLabel(XGraphics g, XRect plot, int index, double slot, string text, bool muted)
    {
        g.DrawString(text, Font(6.5), Brush(muted ? PdfDesign.Muted : PdfDesign.Ink), new XRect(plot.X + index * slot, plot.Bottom + 3, slot, 9), XStringFormats.TopCenter);
    }

    public static Action<XGraphics, XRect> Donut(string title, string about, IReadOnlyList<ShareSlice> slices)
    {
        return (g, r) =>
        {
            var body = Header(g, r, title, about);
            var total = slices.Sum(s => s.Value);
            if (Empty(g, body, total <= 0m))
            {
                return;
            }

            var size = Math.Min(body.Height - 6, body.Width * 0.46);
            var box = new XRect(body.X + 2, body.Y + (body.Height - size) / 2, size, size);
            var angle = -90.0;
            foreach (var slice in slices)
            {
                var sweep = 360.0 * (double)(slice.Value / total);
                if (sweep > 0)
                {
                    g.DrawPie(Pen(Colors.White, 1), Brush(slice.Color), box, angle, Math.Min(sweep, 359.99));
                    angle += sweep;
                }
            }

            var hole = size * 0.56;
            g.DrawEllipse(Brush(Colors.White), box.X + (size - hole) / 2, box.Y + (size - hole) / 2, hole, hole);
            g.DrawString(Short(total), Font(9, true), Brush(PdfDesign.Ink), new XRect(box.X, box.Y + size / 2 - 9, size, 12), XStringFormats.Center);
            g.DrawString("total", Font(6.5), Brush(PdfDesign.Muted), new XRect(box.X, box.Y + size / 2 + 2, size, 9), XStringFormats.Center);

            var legendX = box.Right + 14;
            var legendWidth = body.Right - legendX;
            var rowHeight = Math.Min(20.0, body.Height / slices.Count);
            var y = body.Y + Math.Max(0, (body.Height - rowHeight * slices.Count) / 2);
            foreach (var slice in slices)
            {
                g.DrawRectangle(Brush(slice.Color), legendX, y + 3, 6, 6);
                var name = PdfTextMeasure.Ellipsize(slice.Name, 7, false, (legendWidth - 34) / PointsPerCentimeter);
                g.DrawString(name, Font(7), Brush(PdfDesign.Ink), new XRect(legendX + 10, y, legendWidth - 10, 11), XStringFormats.TopLeft);
                g.DrawString(PdfReportFormat.Percent(slice.Value / total * 100m), Font(7, true), Brush(PdfDesign.Ink), new XRect(legendX, y, legendWidth, 11), XStringFormats.TopRight);
                y += rowHeight;
            }
        };
    }

    public static Action<XGraphics, XRect> HorizontalBars(string title, string about, IReadOnlyList<ShareSlice> rows)
    {
        return (g, r) =>
        {
            var body = Header(g, r, title, about);
            if (Empty(g, body, rows.Count == 0))
            {
                return;
            }

            const double labelWidth = 82;
            const double valueWidth = 34;
            var plotLeft = body.X + labelWidth;
            var plotWidth = body.Width - labelWidth - valueWidth;
            var max = rows.Max(row => row.Value);
            var rowHeight = Math.Min(24.0, body.Height / rows.Count);
            var barHeight = Math.Min(11.0, rowHeight * 0.55);
            for (var i = 0; i < rows.Count; i++)
            {
                var y = body.Y + i * rowHeight;
                var name = PdfTextMeasure.Ellipsize(rows[i].Name, 7, false, (labelWidth - 6) / PointsPerCentimeter);
                g.DrawString(name, Font(7), Brush(PdfDesign.Ink), new XRect(body.X, y, labelWidth - 4, rowHeight), XStringFormats.CenterLeft);
                var width = max <= 0m ? 0 : plotWidth * (double)(rows[i].Value / max);
                g.DrawRectangle(Brush(rows[i].Color), plotLeft, y + (rowHeight - barHeight) / 2, Math.Max(width, 1), barHeight);
                g.DrawString(PdfReportFormat.Percent(rows[i].Value, 1), Font(7, true), Brush(PdfDesign.Ink), new XRect(plotLeft + width + 4, y, valueWidth + 20, rowHeight), XStringFormats.CenterLeft);
            }
        };
    }

    public static Action<XGraphics, XRect> StackedColumns(string title, string about, IReadOnlyList<MonthStack> months, IReadOnlyList<string> seriesNames, IReadOnlyList<Color> colors)
    {
        return (g, r) =>
        {
            var body = Header(g, r, title, about);
            var max = months.Count == 0 ? 0m : months.Max(m => m.Values.Sum());
            if (Empty(g, body, max <= 0m))
            {
                return;
            }

            var legendBottom = DrawLegend(g, body, seriesNames, colors);
            var plot = PlotArea(new XRect(body.X, legendBottom + 4, body.Width, body.Bottom - legendBottom - 4));
            var scale = DrawAxes(g, plot, 0, (double)max, null, value => Short((decimal)value));
            var slot = plot.Width / months.Count;
            var barWidth = Math.Min(slot * 0.55, 30);
            for (var i = 0; i < months.Count; i++)
            {
                var x = plot.X + i * slot + (slot - barWidth) / 2;
                var y = plot.Bottom;
                for (var s = 0; s < months[i].Values.Count; s++)
                {
                    var height = plot.Height * (double)months[i].Values[s] / scale.Top;
                    if (height > 0)
                    {
                        y -= height;
                        g.DrawRectangle(Brush(colors[s]), x, y, barWidth, height);
                    }
                }

                DrawMonthLabel(g, plot, i, slot, months[i].Label, true);
            }
        };
    }

    public static Action<XGraphics, XRect> Commitment(string title, string about, IReadOnlyList<CommitmentPoint> points)
    {
        return (g, r) =>
        {
            var body = Header(g, r, title, about);
            var known = points.Where(p => p.Percent is not null).ToList();
            if (Empty(g, body, known.Count == 0, "Sem receitas para calcular."))
            {
                return;
            }

            DrawLegend(g, body, new[] { "até 60%", "60 a 80%", "acima de 80%" }, new[] { PdfReportFormat.Positive, Amber, PdfReportFormat.Negative });
            var max = Math.Max(110.0, Math.Ceiling((double)known.Max(p => p.Percent!.Value) * 1.15 / 10) * 10);
            var plot = PlotArea(new XRect(body.X, body.Y + 12, body.Width, body.Height - 12));
            var scale = DrawAxes(g, plot, 0, max, 20, value => value.ToString("0", PdfReportFormat.Culture) + "%");
            var slot = plot.Width / points.Count;
            var barWidth = Math.Min(slot * 0.55, 30);
            for (var i = 0; i < points.Count; i++)
            {
                var point = points[i];
                DrawMonthLabel(g, plot, i, slot, point.Label, point.Projected);
                if (point.Percent is null)
                {
                    continue;
                }

                var x = plot.X + i * slot + (slot - barWidth) / 2;
                var color = LevelColor(point.Percent.Value);
                var height = plot.Height * (double)point.Percent.Value / scale.Top;
                if (point.Projected)
                {
                    g.DrawRectangle(DashedPen(color, 0.9), Brush(Mix(color, Colors.White, 0.7)), x, plot.Bottom - height, barWidth, height);
                }
                else
                {
                    g.DrawRectangle(Brush(color), x, plot.Bottom - height, barWidth, height);
                }

                g.DrawString(PdfReportFormat.Percent(point.Percent.Value), Font(6.5, true), Brush(PdfDesign.Ink), new XRect(plot.X + i * slot, plot.Bottom - height - 11, slot, 10), XStringFormats.TopCenter);
            }

            g.DrawLine(DashedPen(PdfReportFormat.Negative, 0.8), plot.X, scale.Y(plot, 100), plot.Right, scale.Y(plot, 100));
        };
    }

    public static Action<XGraphics, XRect> Line(string title, string about, IReadOnlyList<TrendPoint> points, PdfPalette palette, bool markZero)
    {
        return (g, r) =>
        {
            var body = Header(g, r, title, about);
            if (Empty(g, body, points.Count == 0))
            {
                return;
            }

            var plot = PlotArea(body, 38, 16);
            var scale = DrawAxes(g, plot, Math.Min(0.0, (double)points.Min(p => p.Value)), Math.Max(0.0, (double)points.Max(p => p.Value)), null, value => Short((decimal)value), 38);
            if (markZero && scale.Bottom < 0)
            {
                g.DrawLine(DashedPen(PdfReportFormat.Negative, 0.8), plot.X, scale.Y(plot, 0), plot.Right, scale.Y(plot, 0));
            }

            var slot = plot.Width / points.Count;
            var lastActual = points.Count(p => !p.Projected) - 1;
            XPoint? previous = null;
            for (var i = 0; i < points.Count; i++)
            {
                var point = new XPoint(plot.X + i * slot + slot / 2, scale.Y(plot, (double)points[i].Value));
                var projected = points[i].Projected;
                var color = projected ? PdfReportFormat.Teal : palette.Accent;
                if (previous is not null)
                {
                    g.DrawLine(projected ? DashedPen(color, 1.8) : Pen(color, 1.8), previous.Value, point);
                }

                g.DrawEllipse(Brush(color), point.X - 2.5, point.Y - 2.5, 5, 5);
                DrawMonthLabel(g, plot, i, slot, points[i].Label, projected);
                if (i == points.Count - 1 || i == lastActual)
                {
                    g.DrawString(Short(points[i].Value), Font(7, true), Brush(PdfDesign.Ink), new XRect(point.X - 30, point.Y - 13, 60, 10), XStringFormats.TopCenter);
                }

                previous = point;
            }
        };
    }

    private static double DrawLegend(XGraphics g, XRect body, IReadOnlyList<string> names, IReadOnlyList<Color> colors)
    {
        var x = body.X;
        var y = body.Y;
        for (var i = 0; i < names.Count; i++)
        {
            var label = PdfTextMeasure.Ellipsize(names[i], 6.5, false, 3.2);
            var width = PdfTextMeasure.WidthCm(label, 6.5, false) * PointsPerCentimeter + 18;
            if (x + width > body.Right && x > body.X)
            {
                x = body.X;
                y += 10;
            }

            g.DrawRectangle(Brush(colors[i]), x, y + 2, 6, 6);
            g.DrawString(label, Font(6.5), Brush(PdfDesign.Muted), new XRect(x + 9, y, width, 10), XStringFormats.TopLeft);
            x += width;
        }

        return y + 10;
    }

    private static Color LevelColor(decimal percent)
    {
        if (percent <= WarnLimit)
        {
            return PdfReportFormat.Positive;
        }

        return percent <= HighLimit ? Amber : PdfReportFormat.Negative;
    }

    private static Color Mix(Color color, Color other, double amount)
    {
        return new Color(
            (byte)(color.R + (other.R - color.R) * amount),
            (byte)(color.G + (other.G - color.G) * amount),
            (byte)(color.B + (other.B - color.B) * amount));
    }
}
