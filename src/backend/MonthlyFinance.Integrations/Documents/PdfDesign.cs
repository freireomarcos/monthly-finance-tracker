using System.Globalization;
using MigraDoc.DocumentObjectModel;
using MigraDoc.Rendering;
using PdfSharp.Pdf;

namespace MonthlyFinance.Integrations.Documents;

internal static class PdfDesign
{
    public const double PageWidthCm = 21;
    public const double MarginCm = 1.8;
    public const double UsableWidthCm = PageWidthCm - 2 * MarginCm;

    public static readonly Color Ink = new(0x1B, 0x24, 0x30);
    public static readonly Color Muted = new(0x5B, 0x66, 0x76);
    public static readonly Color CodeInk = new(0x4A, 0x52, 0x5C);
    public static readonly Color Line = new(0xDF, 0xE4, 0xEA);
    public static readonly Color Hairline = new(0xD5, 0xDB, 0xE3);
    public static readonly Color RunningText = new(0x5B, 0x66, 0x76);
    public static readonly Color RunningRule = new(0xD5, 0xDB, 0xE3);
    public static readonly Color Soft = new(0xF4, 0xF6, 0xF9);
    public static readonly Color Warn = new(0x8A, 0x5A, 0x00);
    public static readonly Color WarnTitle = new(0x5C, 0x3B, 0x00);
    public static readonly Color WarnSoft = new(0xFD, 0xF3, 0xDD);

    private static readonly object RenderLock = new();

    public static byte[] Serialized(Func<byte[]> render)
    {
        lock (RenderLock)
        {
            return render();
        }
    }

    private static readonly CultureInfo Culture = new("pt-BR");

    public static PdfDocumentRenderer CreateRenderer(Document document)
    {
        return new PdfDocumentRenderer(true) { Document = document };
    }

    public static byte[] Save(PdfDocument document)
    {
        document.Options.FlateEncodeMode = PdfFlateEncodeMode.BestCompression;
        document.Options.CompressContentStreams = true;
        using var stream = new MemoryStream();
        document.Save(stream, false);
        return stream.ToArray();
    }

    public static string Caps(string text)
    {
        return text.ToUpper(Culture);
    }

    public static Section CreateSection(Document document, string? footerLeft, string footerRight, bool pageNumbers = false, bool differentFirstPage = false)
    {
        var normal = document.Styles["Normal"];
        normal.Font.Name = InterFontResolver.FamilyInter;
        normal.Font.Size = Unit.FromPoint(9);
        normal.Font.Color = Ink;
        normal.ParagraphFormat.SpaceAfter = Unit.FromPoint(0);
        normal.ParagraphFormat.LineSpacing = 1.2;
        normal.ParagraphFormat.LineSpacingRule = LineSpacingRule.Multiple;

        var section = document.AddSection();
        section.PageSetup.PageFormat = PageFormat.A4;
        section.PageSetup.TopMargin = Unit.FromCentimeter(1.5);
        section.PageSetup.BottomMargin = Unit.FromCentimeter(1.8);
        section.PageSetup.LeftMargin = Unit.FromCentimeter(MarginCm);
        section.PageSetup.RightMargin = Unit.FromCentimeter(MarginCm);
        section.PageSetup.FooterDistance = Unit.FromCentimeter(0.8);

        AddFooter(section.Footers.Primary, footerLeft, footerRight, pageNumbers);
        if (differentFirstPage)
        {
            section.PageSetup.DifferentFirstPageHeaderFooter = true;
            section.PageSetup.HeaderDistance = Unit.FromCentimeter(0.8);
            AddFooter(section.Footers.FirstPage, footerLeft, footerRight, pageNumbers);
        }

        return section;
    }

    private static void AddFooter(HeaderFooter target, string? left, string right, bool pageNumbers)
    {
        var footer = target.AddParagraph();
        footer.Format.Font.Size = Unit.FromPoint(7.5);
        footer.Format.Font.Color = RunningText;
        footer.Format.Borders.Top.Width = Unit.FromPoint(0.5);
        footer.Format.Borders.Top.Color = RunningRule;
        footer.Format.Borders.DistanceFromTop = Unit.FromPoint(4);
        footer.Format.TabStops.AddTabStop(Unit.FromCentimeter(UsableWidthCm), TabAlignment.Right);
        if (pageNumbers)
        {
            footer.AddText("P\u00E1gina ");
            footer.AddPageField();
            footer.AddText(" de ");
            footer.AddNumPagesField();
        }
        else
        {
            footer.AddText(left ?? string.Empty);
        }

        footer.AddTab();
        footer.AddText(right);
    }
}
