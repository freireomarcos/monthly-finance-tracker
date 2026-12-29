using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api/catalog")]
public class CatalogController : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<CatalogDto>> Get([FromServices] GetCatalogHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(ct);
        return result.ToActionResult();
    }
}
