using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.MonthlyBills;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api")]
public class MonthlyBillsController : ApiControllerBase
{
    private readonly MonthlyBillsHandler _bills;

    public MonthlyBillsController(MonthlyBillsHandler bills)
    {
        _bills = bills;
    }

    [HttpPut("monthly-bills/{id:guid}")]
    public async Task<ActionResult> Update(Guid id, UpdateMonthlyBillRequest request, CancellationToken ct)
    {
        return (await _bills.UpdateBill(CurrentUserId, id, request, ct)).ToActionResult();
    }

    [HttpDelete("monthly-bills/{id:guid}")]
    public async Task<ActionResult> Remove(Guid id, CancellationToken ct)
    {
        return (await _bills.RemoveBill(CurrentUserId, id, ct)).ToActionResult();
    }

    [HttpPost("monthly-bills/{id:guid}/payments")]
    public async Task<ActionResult> RegisterPayment(Guid id, RegisterPaymentRequest request, CancellationToken ct)
    {
        return (await _bills.RegisterPayment(CurrentUserId, id, request, ct)).ToActionResult();
    }

    [HttpPost("monthly-bills/{id:guid}/withdrawals")]
    public async Task<ActionResult> RegisterWithdrawal(Guid id, RegisterWithdrawalRequest request, CancellationToken ct)
    {
        return (await _bills.RegisterWithdrawal(CurrentUserId, id, request, ct)).ToActionResult();
    }

    [HttpDelete("withdrawals/{id:guid}")]
    public async Task<ActionResult> RemoveWithdrawal(Guid id, CancellationToken ct)
    {
        return (await _bills.RemoveWithdrawal(CurrentUserId, id, ct)).ToActionResult();
    }

    [HttpDelete("payments/{id:guid}")]
    public async Task<ActionResult> RemovePayment(Guid id, CancellationToken ct)
    {
        return (await _bills.RemovePayment(CurrentUserId, id, ct)).ToActionResult();
    }
}
