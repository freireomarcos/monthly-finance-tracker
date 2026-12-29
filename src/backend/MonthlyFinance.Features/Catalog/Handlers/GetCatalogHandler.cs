using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Catalog;

public class GetCatalogHandler
{
    private readonly ICatalogReadPort _catalog;

    public GetCatalogHandler(ICatalogReadPort catalog)
    {
        _catalog = catalog;
    }

    public async Task<Result<CatalogDto>> Handle(CancellationToken ct)
    {
        return Result<CatalogDto>.Ok(await _catalog.GetAsync(ct));
    }
}
