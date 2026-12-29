using MigraDoc.DocumentObjectModel;

namespace MonthlyFinance.Integrations.Documents;

internal static class PdfSectionHeading
{
    public static void Style(Paragraph paragraph, PdfPalette palette)
    {
        paragraph.Format.Font.Size = Unit.FromPoint(7.5);
        paragraph.Format.Font.Bold = true;
        paragraph.Format.Font.Color = palette.Accent;
        paragraph.Format.KeepWithNext = true;
    }

    public static Paragraph AddToSection(Section section, string text, PdfPalette palette)
    {
        var paragraph = section.AddParagraph(PdfDesign.Caps(text));
        Style(paragraph, palette);
        paragraph.Format.SpaceBefore = Unit.FromPoint(16);
        paragraph.Format.SpaceAfter = Unit.FromPoint(3);
        return paragraph;
    }
}
