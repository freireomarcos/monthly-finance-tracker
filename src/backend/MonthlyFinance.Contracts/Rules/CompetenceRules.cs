using System.Globalization;

namespace MonthlyFinance.Contracts.Rules;

public static class CompetenceRules
{
    public const string NotEditableMessage = "Somente o mês mais recente pode ser alterado.";
    public const string InvalidMessage = "Competência inválida. Use o primeiro dia do mês.";
    public const string AlreadyOpenMessage = "Este mês já foi aberto.";

    public static bool IsFirstDay(DateOnly competence)
    {
        return competence.Day == 1;
    }

    public static DateOnly Of(DateOnly date)
    {
        return new DateOnly(date.Year, date.Month, 1);
    }

    public static DateOnly Next(DateOnly competence)
    {
        return competence.AddMonths(1);
    }

    public static DateOnly? DueDateOf(DateOnly competence, int? dueDay)
    {
        if (dueDay is null)
        {
            return null;
        }

        var day = Math.Min(dueDay.Value, DateTime.DaysInMonth(competence.Year, competence.Month));
        return new DateOnly(competence.Year, competence.Month, day);
    }

    public static bool IsEditable(DateOnly competence, DateOnly? latest)
    {
        return latest is not null && competence == latest.Value;
    }

    public static bool TryParse(string? text, out DateOnly competence)
    {
        return DateOnly.TryParseExact(text, "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out competence);
    }
}
