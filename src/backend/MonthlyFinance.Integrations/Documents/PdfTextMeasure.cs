using PdfSharp.Drawing;

namespace MonthlyFinance.Integrations.Documents;

internal static class PdfTextMeasure
{
    private const double PointsPerCentimeter = 28.3465;

    public static double WidthCm(string text, double sizePoints, bool bold = false)
    {
        using var graphics = XGraphics.CreateMeasureContext(new XSize(4000, 4000), XGraphicsUnit.Point, XPageDirection.Downwards);
        var font = new XFont(InterFontResolver.FamilyInter, sizePoints, bold ? XFontStyle.Bold : XFontStyle.Regular);
        return graphics.MeasureString(text, font).Width / PointsPerCentimeter;
    }

    public static string Ellipsize(string text, double sizePoints, bool bold, double maxCm)
    {
        if (WidthCm(text, sizePoints, bold) <= maxCm)
        {
            return text;
        }

        var cut = text;
        while (cut.Length > 1 && WidthCm(cut + "…", sizePoints, bold) > maxCm)
        {
            cut = cut[..^1];
        }

        return cut.TrimEnd() + "…";
    }
}
