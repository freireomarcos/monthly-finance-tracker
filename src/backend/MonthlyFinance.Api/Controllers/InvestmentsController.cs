using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Investments;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api/investments")]
public class InvestmentsController : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<InvestmentSummaryDto>> Get([FromServices] GetInvestmentsHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, ct);
        return result.ToActionResult();
    }
}
