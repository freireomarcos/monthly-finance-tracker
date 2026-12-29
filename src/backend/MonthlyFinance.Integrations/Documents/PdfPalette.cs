using MigraDoc.DocumentObjectModel;

namespace MonthlyFinance.Integrations.Documents;

/// <summary>
/// Cores de destaque fixas do PDF (azul do sistema, escurecido para ter contraste legivel sobre o branco).
/// Os neutros e o aviso ficam fixos em <see cref="PdfDesign"/>.
/// </summary>
internal sealed class PdfPalette
{
    private PdfPalette(Color accent, Color accentSoft, Color accentBorder, Color highlight)
    {
        Accent = accent;
        AccentSoft = accentSoft;
        AccentBorder = accentBorder;
        Highlight = highlight;
    }

    public Color Accent { get; }

    public Color AccentSoft { get; }

    public Color AccentBorder { get; }

    public Color Highlight { get; }

    public static PdfPalette Default { get; } = new(
        new Color(43, 65, 107),
        new Color(234, 236, 240),
        new Color(204, 209, 220),
        new Color(65, 94, 140));
}
