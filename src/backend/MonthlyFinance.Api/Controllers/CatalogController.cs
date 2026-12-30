using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Catalog;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api/catalog")]
public class CatalogController : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<CatalogDto>> Get([FromServices] CatalogHandler handler, CancellationToken ct)
    {
        return (await handler.Get(ct)).ToActionResult();
    }
}
