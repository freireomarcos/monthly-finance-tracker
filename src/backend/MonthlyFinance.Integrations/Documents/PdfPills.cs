using MigraDoc.DocumentObjectModel;
using MigraDoc.Rendering;
using PdfSharp.Drawing;
using Color = MigraDoc.DocumentObjectModel.Color;

namespace MonthlyFinance.Integrations.Documents;

/// <summary>
/// MigraDoc nao desenha cantos arredondados. Cada pilula (e cada painel) e registrada junto do paragrafo que carrega o texto:
/// depois do layout, a posicao do paragrafo na pagina e consultada e a forma e desenhada ATRAS do texto.
/// </summary>
internal sealed class PdfPills
{
    private const double PointsPerCentimeter = 28.3465;
    private const double TopBandCm = 0.5;

    private readonly List<Pill> _pills = new();
    private readonly List<Panel> _panels = new();
    private readonly List<Canvas> _canvases = new();
    private Color? _topBand;

    private sealed record Pill(Paragraph Owner, double LeftCm, double WidthCm, double HeightPoints, double CenterOffsetPoints, Color Fill, Color? Border, double? RadiusPoints, string? Text, Color TextColor, double TextSizePoints);

    private sealed record Panel(Paragraph Owner, double PaddingPoints, double RadiusPoints, Color Fill);

    private sealed record Canvas(Paragraph Owner, Action<XGraphics, XRect> Draw);

    private sealed record Located(int Page, double TopPoints, double HeightPoints);

    public void Add(Paragraph owner, double leftCm, double widthCm, double heightPoints, double centerOffsetPoints, Color fill, Color? border, double? radiusPoints = null, string? text = null, Color textColor = default, double textSizePoints = 0)
    {
        _pills.Add(new Pill(owner, leftCm, widthCm, heightPoints, centerOffsetPoints, fill, border, radiusPoints, text, textColor, textSizePoints));
    }

    /// <summary>Painel em largura total atras de um paragrafo (que deve ter recuos e espacos que acomodem o padding).</summary>
    public void AddPanel(Paragraph owner, double paddingPoints, double radiusPoints, Color fill)
    {
        _panels.Add(new Panel(owner, paddingPoints, radiusPoints, fill));
    }

    /// <summary>Area livre: o paragrafo reserva a altura e, depois do layout, o desenho e feito exatamente ali.</summary>
    public void AddCanvas(Paragraph owner, Action<XGraphics, XRect> draw)
    {
        _canvases.Add(new Canvas(owner, draw));
    }

    /// <summary>Faixa na cor da paleta no topo da primeira pagina, de borda a borda.</summary>
    public void SetTopBand(Color color)
    {
        _topBand = color;
    }

    public void Paint(PdfDocumentRenderer renderer)
    {
        var located = Locate(renderer.DocumentRenderer);
        renderer.RenderPages(1, renderer.PageCount);

        if (_topBand.HasValue)
        {
            var first = renderer.PdfDocument.Pages[0];
            using var band = XGraphics.FromPdfPage(first, XGraphicsPdfPageOptions.Prepend);
            band.DrawRectangle(new XSolidBrush(ToColor(_topBand.Value)), 0, 0, first.Width.Point, TopBandCm * PointsPerCentimeter);
        }

        var pages = _panels.Select(p => p.Owner).Concat(_pills.Select(p => p.Owner)).Concat(_canvases.Select(c => c.Owner))
            .Where(located.ContainsKey)
            .Select(o => located[o].Page)
            .Distinct();

        foreach (var page in pages)
        {
            using var graphics = XGraphics.FromPdfPage(renderer.PdfDocument.Pages[page - 1], XGraphicsPdfPageOptions.Prepend);
            foreach (var panel in _panels.Where(p => located.TryGetValue(p.Owner, out var l) && l.Page == page))
            {
                DrawPanel(graphics, panel, located[panel.Owner]);
            }

            foreach (var pill in _pills.Where(p => located.TryGetValue(p.Owner, out var l) && l.Page == page))
            {
                DrawPill(graphics, pill, located[pill.Owner].TopPoints);
            }

            foreach (var canvas in _canvases.Where(c => located.TryGetValue(c.Owner, out var l) && l.Page == page))
            {
                var area = located[canvas.Owner];
                canvas.Draw(graphics, new XRect(PdfDesign.MarginCm * PointsPerCentimeter, area.TopPoints, PdfDesign.UsableWidthCm * PointsPerCentimeter, area.HeightPoints));
            }
        }
    }

    private static void DrawPill(XGraphics graphics, Pill pill, double topPoints)
    {
        var x = (PdfDesign.MarginCm + pill.LeftCm) * PointsPerCentimeter;
        var y = topPoints + pill.CenterOffsetPoints - pill.HeightPoints / 2;
        var width = pill.WidthCm * PointsPerCentimeter;
        var brush = new XSolidBrush(ToColor(pill.Fill));
        var pen = pill.Border is null ? null : new XPen(ToColor(pill.Border.Value), 0.5);
        var ellipse = pill.RadiusPoints.HasValue ? 2 * pill.RadiusPoints.Value : pill.HeightPoints;
        graphics.DrawRoundedRectangle(pen, brush, x, y, width, pill.HeightPoints, ellipse, ellipse);
        if (pill.Text is not null)
        {
            var font = new XFont(InterFontResolver.FamilyInter, pill.TextSizePoints, XFontStyle.Bold);
            graphics.DrawString(pill.Text, font, new XSolidBrush(ToColor(pill.TextColor)), new XRect(x, y, width, pill.HeightPoints), XStringFormats.Center);
        }
    }

    private static void DrawPanel(XGraphics graphics, Panel panel, Located location)
    {
        var x = PdfDesign.MarginCm * PointsPerCentimeter;
        var y = location.TopPoints - panel.PaddingPoints;
        var width = PdfDesign.UsableWidthCm * PointsPerCentimeter;
        var height = location.HeightPoints + 2 * panel.PaddingPoints;
        graphics.DrawRoundedRectangle(new XSolidBrush(ToColor(panel.Fill)), x, y, width, height, 2 * panel.RadiusPoints, 2 * panel.RadiusPoints);
    }

    private Dictionary<Paragraph, Located> Locate(DocumentRenderer documentRenderer)
    {
        var owners = _pills.Select(p => p.Owner).Concat(_panels.Select(p => p.Owner)).Concat(_canvases.Select(c => c.Owner)).ToHashSet();
        var result = new Dictionary<Paragraph, Located>();
        var pages = documentRenderer.FormattedDocument.PageCount;
        for (var page = 1; page <= pages; page++)
        {
            foreach (var info in documentRenderer.GetRenderInfoFromPage(page))
            {
                if (info.DocumentObject is Paragraph paragraph && owners.Contains(paragraph) && !result.ContainsKey(paragraph))
                {
                    var area = info.LayoutInfo.ContentArea;
                    result[paragraph] = new Located(page, area.Y.Point, area.Height.Point);
                }
            }
        }

        return result;
    }

    internal static XColor ToColor(Color color)
    {
        return XColor.FromArgb((int)color.R, (int)color.G, (int)color.B);
    }
}
