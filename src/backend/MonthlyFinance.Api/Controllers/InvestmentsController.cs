using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Investments;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api/investments")]
public class InvestmentsController : ApiControllerBase
{
    private readonly InvestmentsHandler _investments;

    public InvestmentsController(InvestmentsHandler investments)
    {
        _investments = investments;
    }

    [HttpGet]
    public async Task<ActionResult<InvestmentSummaryDto>> Get(CancellationToken ct)
    {
        return (await _investments.Get(CurrentUserId, ct)).ToActionResult();
    }

    [HttpPost("openings")]
    public async Task<ActionResult> AddOpening(AddOpeningRequest request, CancellationToken ct)
    {
        return (await _investments.AddOpening(CurrentUserId, request, ct)).ToActionResult();
    }

    [HttpDelete("openings/{id:guid}")]
    public async Task<ActionResult> RemoveOpening(Guid id, CancellationToken ct)
    {
        return (await _investments.RemoveOpening(CurrentUserId, id, ct)).ToActionResult();
    }
}
