using MigraDoc.DocumentObjectModel;
using PdfSharp.Drawing;

namespace MonthlyFinance.Integrations.Documents;

internal sealed record AxisScale(double Bottom, double Top)
{
    public double Y(XRect plot, double value)
    {
        return plot.Bottom - plot.Height * (value - Bottom) / (Top - Bottom);
    }
}

/// <summary>Primitivas comuns dos graficos desenhados direto no PDF.</summary>
internal static class PdfDraw
{
    public const double PointsPerCentimeter = 28.3465;

    private static readonly Color[] CategoryColors =
    {
        new(0x4E, 0x79, 0xA7),
        new(0xF2, 0x8E, 0x2B),
        new(0xE1, 0x57, 0x59),
        new(0x76, 0xB7, 0xB2),
        new(0x59, 0xA1, 0x4F),
        new(0xED, 0xC9, 0x48),
        new(0xB0, 0x7A, 0xA1),
        new(0xFF, 0x9D, 0xA7),
        new(0x9C, 0x75, 0x5F),
        new(0xBA, 0xB0, 0xAC),
        new(0x86, 0xBC, 0xB6)
    };

    public static readonly Color OthersColor = new(0x9C, 0xA3, 0xAF);

    /// <summary>Cor fixa por categoria (mesma paleta e mesma regra da tela de graficos).</summary>
    public static Color CategoryColor(int categoryId)
    {
        return CategoryColors[((categoryId - 1) % CategoryColors.Length + CategoryColors.Length) % CategoryColors.Length];
    }

    public static Color SeriesColor(int index)
    {
        return CategoryColors[index % CategoryColors.Length];
    }

    public static XFont Font(double size, bool bold = false)
    {
        return new XFont(InterFontResolver.FamilyInter, size, bold ? XFontStyle.Bold : XFontStyle.Regular);
    }

    public static XSolidBrush Brush(Color color)
    {
        return new XSolidBrush(PdfPills.ToColor(color));
    }

    public static XPen Pen(Color color, double width)
    {
        return new XPen(PdfPills.ToColor(color), width);
    }

    public static XPen DashedPen(Color color, double width)
    {
        var pen = Pen(color, width);
        pen.DashStyle = XDashStyle.Dash;
        return pen;
    }

    public static string Short(decimal value)
    {
        var abs = Math.Abs(value);
        var text = abs >= 1_000_000m ? (abs / 1_000_000m).ToString("0.#", PdfReportFormat.Culture) + " mi"
            : abs >= 1000m ? (abs / 1000m).ToString("0.#", PdfReportFormat.Culture) + " mil"
            : abs.ToString("0", PdfReportFormat.Culture);
        return value < 0m ? "-" + text : text;
    }

    public static double NiceStep(double raw)
    {
        if (raw <= 0)
        {
            return 1;
        }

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

    /// <summary>Grade, rotulos do eixo Y e linha de base. Rotulos ficam a esquerda de <paramref name="plot"/>.</summary>
    public static AxisScale DrawAxes(XGraphics g, XRect plot, double min, double max, double? fixedStep, Func<double, string> label, double labelWidth = 34)
    {
        if (max - min < 1)
        {
            max = min + 1;
        }

        var step = fixedStep ?? NiceStep((max - min) / 4);
        var scale = new AxisScale(Math.Floor(min / step) * step, Math.Ceiling(max / step) * step);
        var grid = Pen(PdfDesign.Line, 0.5);
        for (var value = scale.Bottom; value <= scale.Top + 0.001; value += step)
        {
            var y = scale.Y(plot, value);
            g.DrawLine(grid, plot.X, y, plot.Right, y);
            g.DrawString(label(value), Font(6.5), Brush(PdfDesign.Muted), new XRect(plot.X - labelWidth, y - 5, labelWidth - 6, 10), XStringFormats.CenterRight);
        }

        g.DrawLine(Pen(PdfDesign.Muted, 0.7), plot.X, scale.Y(plot, 0), plot.Right, scale.Y(plot, 0));
        return scale;
    }
}
