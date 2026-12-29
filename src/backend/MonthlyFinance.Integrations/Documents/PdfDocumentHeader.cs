using MigraDoc.DocumentObjectModel;

namespace MonthlyFinance.Integrations.Documents;

internal sealed record PdfHeaderChip(string? Label, string Value, bool Key, bool Compact = false);

internal static class PdfDocumentHeader
{
    private const double ChipGapCm = 0.18;
    private const double ChipPaddingCm = 0.24;
    private const double ChipLinePoints = 18;
    private const double ChipHeightPoints = 15;
    private const double ChipCenterShiftPoints = 1.7;
    private const double TitleChipGapCm = 0.4;
    private const double TitleChipSafetyCm = 0.3;
    private const double CompactSizePoints = 6.5;
    private const double CompactPaddingCm = 0.14;
    private const double CompactHeightPoints = 11;
    private const double CompactCenterShiftPoints = 3.7;

    public static void Add(Section section, string eyebrowText, string titleText, IReadOnlyList<PdfHeaderChip> chips, PdfPills pills, PdfPalette palette, bool withRule = true, double titleSizePoints = 15, bool chipsBesideTitle = false)
    {
        var eyebrow = section.AddParagraph(PdfDesign.Caps(eyebrowText));
        eyebrow.Format.Font.Size = Unit.FromPoint(7.5);
        eyebrow.Format.Font.Color = PdfDesign.Muted;

        var title = section.AddParagraph(titleText);
        title.Format.Font.Size = Unit.FromPoint(titleSizePoints);
        title.Format.Font.Bold = true;
        title.Format.LineSpacing = 1.15;
        title.Format.SpaceBefore = Unit.FromPoint(6);
        title.Format.SpaceAfter = Unit.FromPoint(4);

        var titleWidthCm = PdfTextMeasure.WidthCm(titleText, titleSizePoints, true);
        var chipsWidthCm = chips.Sum(WidthOf) + Math.Max(chips.Count - 1, 0) * ChipGapCm;
        if (chipsBesideTitle && chips.Count > 0 && titleWidthCm + TitleChipGapCm + chipsWidthCm + TitleChipSafetyCm <= PdfDesign.UsableWidthCm)
        {
            AddChipsBesideTitle(title, titleWidthCm + TitleChipGapCm, chips, pills, palette);
        }
        else
        {
            AddChips(section, chips, pills, palette);
        }

        if (!withRule)
        {
            return;
        }

        var rule = section.AddParagraph();
        rule.Format.Font.Size = Unit.FromPoint(1);
        rule.Format.SpaceBefore = Unit.FromPoint(6);
        rule.Format.Borders.Bottom.Width = Unit.FromPoint(1.6);
        rule.Format.Borders.Bottom.Color = PdfDesign.Ink;
    }

    private static void AddChips(Section section, IReadOnlyList<PdfHeaderChip> chips, PdfPills pills, PdfPalette palette)
    {
        if (chips.Count == 0)
        {
            return;
        }

        var line = section.AddParagraph();
        line.Format.LineSpacingRule = LineSpacingRule.Exactly;
        line.Format.LineSpacing = Unit.FromPoint(ChipLinePoints);

        var left = 0.0;
        foreach (var chip in chips)
        {
            var width = WidthOf(chip);
            line.Format.TabStops.AddTabStop(Unit.FromCentimeter(left + PaddingOf(chip)));
            line.AddTab();
            AddRuns(line, chip, palette);
            AddPill(pills, line, chip, left, width, palette);
            left += width + ChipGapCm;
        }
    }

    private static void AddChipsBesideTitle(Paragraph title, double startCm, IReadOnlyList<PdfHeaderChip> chips, PdfPills pills, PdfPalette palette)
    {
        title.Format.LineSpacingRule = LineSpacingRule.Exactly;
        title.Format.LineSpacing = Unit.FromPoint(ChipLinePoints);

        var left = startCm;
        foreach (var chip in chips)
        {
            var width = WidthOf(chip);
            title.Format.TabStops.AddTabStop(Unit.FromCentimeter(left + PaddingOf(chip)));
            title.AddTab();
            AddRuns(title, chip, palette);
            AddPill(pills, title, chip, left, width, palette);
            left += width + ChipGapCm;
        }
    }

    private static double PaddingOf(PdfHeaderChip chip) => chip.Compact ? CompactPaddingCm : ChipPaddingCm;

    private static void AddPill(PdfPills pills, Paragraph owner, PdfHeaderChip chip, double left, double width, PdfPalette palette)
    {
        if (chip.Compact)
        {
            pills.Add(owner, left, width, CompactHeightPoints, ChipLinePoints / 2 + CompactCenterShiftPoints, palette.AccentSoft, null);
            return;
        }

        pills.Add(owner, left, width, ChipHeightPoints, ChipLinePoints / 2 + ChipCenterShiftPoints, chip.Key ? palette.AccentSoft : PdfDesign.Soft, chip.Key ? palette.AccentBorder : PdfDesign.Line);
    }

    private static double WidthOf(PdfHeaderChip chip)
    {
        if (chip.Compact)
        {
            return PdfTextMeasure.WidthCm(chip.Value, CompactSizePoints) + 2 * CompactPaddingCm + 0.06;
        }

        var value = PdfTextMeasure.WidthCm(chip.Value, 8, chip.Key);
        var label = chip.Label is null ? 0 : PdfTextMeasure.WidthCm(PdfDesign.Caps(chip.Label) + "  ", 6.5, true);
        return value + label + 2 * ChipPaddingCm + 0.06;
    }

    private static void AddRuns(Paragraph paragraph, PdfHeaderChip chip, PdfPalette palette)
    {
        if (chip.Compact)
        {
            var small = paragraph.AddFormattedText(chip.Value);
            small.Font.Size = Unit.FromPoint(CompactSizePoints);
            small.Font.Bold = false;
            small.Font.Color = palette.Accent;
            return;
        }

        if (chip.Label is not null)
        {
            var label = paragraph.AddFormattedText(PdfDesign.Caps(chip.Label) + "  ", TextFormat.Bold);
            label.Font.Size = Unit.FromPoint(6.5);
            label.Font.Color = PdfDesign.Muted;
        }

        var value = paragraph.AddFormattedText(chip.Value, chip.Key ? TextFormat.Bold : 0);
        value.Font.Size = Unit.FromPoint(8);
        value.Font.Color = chip.Key ? palette.Accent : PdfDesign.Ink;
    }
}
