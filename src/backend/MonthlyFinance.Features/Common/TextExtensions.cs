namespace MonthlyFinance.Features.Common;

public static class TextExtensions
{
    /// <summary>Texto opcional: espacos nas pontas saem e vazio vira nulo.</summary>
    public static string? TrimOrNull(this string? text)
    {
        return string.IsNullOrWhiteSpace(text) ? null : text.Trim();
    }
}
