using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.MonthlyBills;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api")]
public class MonthlyBillsController : ApiControllerBase
{
    [HttpPut("monthly-bills/{id:guid}")]
    public async Task<ActionResult> Update(Guid id, UpdateMonthlyBillRequest request, [FromServices] UpdateMonthlyBillHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, id, request, ct);
        return result.ToActionResult();
    }

    [HttpDelete("monthly-bills/{id:guid}")]
    public async Task<ActionResult> Remove(Guid id, [FromServices] RemoveMonthlyBillHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, id, ct);
        return result.ToActionResult();
    }

    [HttpPost("monthly-bills/{id:guid}/payments")]
    public async Task<ActionResult> RegisterPayment(Guid id, RegisterPaymentRequest request, [FromServices] RegisterPaymentHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, id, request, ct);
        return result.ToActionResult();
    }

    [HttpPost("monthly-bills/{id:guid}/withdrawals")]
    public async Task<ActionResult> RegisterWithdrawal(Guid id, RegisterWithdrawalRequest request, [FromServices] RegisterWithdrawalHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, id, request, ct);
        return result.ToActionResult();
    }

    [HttpDelete("withdrawals/{id:guid}")]
    public async Task<ActionResult> RemoveWithdrawal(Guid id, [FromServices] RemoveWithdrawalHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, id, ct);
        return result.ToActionResult();
    }

    [HttpDelete("payments/{id:guid}")]
    public async Task<ActionResult> RemovePayment(Guid id, [FromServices] RemovePaymentHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, id, ct);
        return result.ToActionResult();
    }
}
