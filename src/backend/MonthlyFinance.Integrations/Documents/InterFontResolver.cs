using PdfSharp.Fonts;

namespace MonthlyFinance.Integrations.Documents;

public class InterFontResolver : IFontResolver
{
    public const string FamilyInter = "Inter";
    private const string FaceRegular = "Inter#Regular";
    private const string FaceBold = "Inter#Bold";
    private const string FaceItalic = "Inter#Italic";
    private const string FaceBoldItalic = "Inter#BoldItalic";

    public byte[] GetFont(string faceName)
    {
        var fileName = faceName switch
        {
            FaceRegular => "Inter-Regular.ttf",
            FaceBold => "Inter-Bold.ttf",
            FaceItalic => "Inter-Italic.ttf",
            FaceBoldItalic => "Inter-BoldItalic.ttf",
            _ => throw new ArgumentException($"Fonte nao mapeada: {faceName}")
        };

        var path = Path.Combine(AppContext.BaseDirectory, "Assets", "Fonts", fileName);
        return File.ReadAllBytes(path);
    }

    public FontResolverInfo ResolveTypeface(string familyName, bool isBold, bool isItalic)
    {
        if (!familyName.Equals(FamilyInter, StringComparison.OrdinalIgnoreCase))
        {
            throw new ArgumentException($"Familia de fonte nao suportada pelo InterFontResolver: {familyName}");
        }

        var face = (isBold, isItalic) switch
        {
            (true, true) => FaceBoldItalic,
            (true, false) => FaceBold,
            (false, true) => FaceItalic,
            _ => FaceRegular
        };
        return new FontResolverInfo(face);
    }
}
