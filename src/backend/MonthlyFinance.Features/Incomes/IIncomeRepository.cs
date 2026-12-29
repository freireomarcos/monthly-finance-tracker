namespace MonthlyFinance.Features.Incomes;

public interface IIncomeRepository
{
    Task<Income?> GetAsync(Guid userId, Guid id, CancellationToken ct);

    Task<IReadOnlyList<Income>> ListAsync(Guid userId, DateOnly competence, CancellationToken ct);

    void Add(Income income);

    void AddRange(IEnumerable<Income> incomes);

    void Remove(Income income);

    Task SaveAsync(CancellationToken ct);
}
