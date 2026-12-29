using MigraDoc.DocumentObjectModel;
using MigraDoc.DocumentObjectModel.Tables;

namespace MonthlyFinance.Integrations.Documents;

internal static class PdfReportTables
{
    public static Table Create(Section section, params double[] widthsCm)
    {
        var table = section.AddTable();
        table.Borders.Width = 0;
        table.Rows.LeftIndent = 0;
        table.LeftPadding = Unit.FromPoint(4);
        table.RightPadding = Unit.FromPoint(4);
        table.TopPadding = Unit.FromPoint(3.5);
        table.BottomPadding = Unit.FromPoint(3.5);
        foreach (var width in widthsCm)
        {
            table.AddColumn(Unit.FromCentimeter(width));
        }

        return table;
    }

    private static ParagraphAlignment Aligned(IReadOnlyList<ParagraphAlignment> alignments, int column)
    {
        return column == 0 ? alignments[column] : ParagraphAlignment.Center;
    }

    public static void Header(Table table, IReadOnlyList<string> headers, IReadOnlyList<ParagraphAlignment> alignments)
    {
        var row = table.AddRow();
        row.HeadingFormat = true;
        row.Shading.Color = PdfDesign.Soft;
        row.VerticalAlignment = VerticalAlignment.Center;
        for (var i = 0; i < headers.Count; i++)
        {
            var paragraph = row.Cells[i].AddParagraph(PdfDesign.Caps(headers[i]));
            paragraph.Format.Font.Size = Unit.FromPoint(6.5);
            paragraph.Format.Font.Bold = true;
            paragraph.Format.Font.Color = PdfDesign.Muted;
            paragraph.Format.Alignment = Aligned(alignments, i);
        }
    }

    public static void Body(Table table, IReadOnlyList<string> texts, IReadOnlyList<ParagraphAlignment> alignments, IReadOnlyList<Color?>? colors = null, bool bold = false)
    {
        var row = table.AddRow();
        row.VerticalAlignment = VerticalAlignment.Center;
        row.Borders.Bottom.Width = Unit.FromPoint(0.5);
        row.Borders.Bottom.Color = PdfDesign.Line;
        for (var i = 0; i < texts.Count; i++)
        {
            var paragraph = row.Cells[i].AddParagraph();
            var run = paragraph.AddFormattedText(texts[i], bold ? TextFormat.Bold : 0);
            run.Font.Size = Unit.FromPoint(8);
            run.Font.Color = colors is not null && colors[i].HasValue ? colors[i]!.Value : PdfDesign.Ink;
            paragraph.Format.Alignment = Aligned(alignments, i);
        }
    }
}
