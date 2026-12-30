using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Incomes;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api/incomes")]
public class IncomesController : ApiControllerBase
{
    private readonly IncomesHandler _incomes;

    public IncomesController(IncomesHandler incomes)
    {
        _incomes = incomes;
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult> Update(Guid id, IncomeRequest request, CancellationToken ct)
    {
        return (await _incomes.Update(CurrentUserId, id, request, ct)).ToActionResult();
    }

    [HttpDelete("{id:guid}")]
    public async Task<ActionResult> Remove(Guid id, CancellationToken ct)
    {
        return (await _incomes.Remove(CurrentUserId, id, ct)).ToActionResult();
    }
}
