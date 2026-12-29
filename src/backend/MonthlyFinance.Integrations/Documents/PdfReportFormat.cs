using System.Globalization;
using MigraDoc.DocumentObjectModel;

namespace MonthlyFinance.Integrations.Documents;

internal static class PdfReportFormat
{
    public static readonly CultureInfo Culture = new("pt-BR");

    public static readonly Color Positive = new(0x15, 0x80, 0x3D);
    public static readonly Color Negative = new(0xB9, 0x1C, 0x1C);
    public static readonly Color Teal = new(0x0D, 0x94, 0x88);
    public static readonly Color OnAccent = new(0xDD, 0xE4, 0xF2);

    public static string Money(decimal value)
    {
        return value.ToString("C2", Culture);
    }

    public static string Percent(decimal value, int digits = 0)
    {
        return value.ToString($"N{digits}", Culture) + "%";
    }

    public static string SignedPercent(decimal value)
    {
        var text = Math.Abs(value).ToString("N1", Culture) + "%";
        return value == 0m ? text : (value > 0m ? "+" : "-") + text;
    }

    public static string SignedMoney(decimal value)
    {
        var text = Math.Abs(value).ToString("C2", Culture);
        return value == 0m ? text : (value > 0m ? "+" : "-") + text;
    }

    public static string MonthTitle(DateOnly competence)
    {
        var text = competence.ToString("MMMM yyyy", Culture);
        return char.ToUpper(text[0], Culture) + text[1..];
    }

    public static string Day(DateOnly? date)
    {
        return date is null ? "-" : date.Value.ToString("dd/MM", Culture);
    }
}
