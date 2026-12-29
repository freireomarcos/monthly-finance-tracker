using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Catalog;

public interface ICatalogReadPort
{
    Task<CatalogDto> GetAsync(CancellationToken ct);
}
