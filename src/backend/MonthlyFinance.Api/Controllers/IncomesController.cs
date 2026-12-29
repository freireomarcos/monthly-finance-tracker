using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Incomes;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api/incomes")]
public class IncomesController : ApiControllerBase
{
    [HttpPut("{id:guid}")]
    public async Task<ActionResult> Update(Guid id, IncomeRequest request, [FromServices] UpdateIncomeHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, id, request, ct);
        return result.ToActionResult();
    }

    [HttpPatch("{id:guid}/received")]
    public async Task<ActionResult> SetReceived(Guid id, SetReceivedRequest request, [FromServices] SetIncomeReceivedHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, id, request, ct);
        return result.ToActionResult();
    }

    [HttpDelete("{id:guid}")]
    public async Task<ActionResult> Remove(Guid id, [FromServices] RemoveIncomeHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, id, ct);
        return result.ToActionResult();
    }
}
