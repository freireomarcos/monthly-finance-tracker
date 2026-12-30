using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.UserBills;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api/user-bills")]
public class UserBillsController : ApiControllerBase
{
    private readonly UserBillsHandler _bills;

    public UserBillsController(UserBillsHandler bills)
    {
        _bills = bills;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UserBillDto>>> List(CancellationToken ct)
    {
        return (await _bills.List(CurrentUserId, ct)).ToActionResult();
    }

    [HttpPost]
    public async Task<ActionResult<UserBillDto>> Create(UserBillRequest request, CancellationToken ct)
    {
        return (await _bills.Create(CurrentUserId, request, ct)).ToActionResult();
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult> Update(Guid id, UserBillRequest request, CancellationToken ct)
    {
        return (await _bills.Update(CurrentUserId, id, request, ct)).ToActionResult();
    }

    [HttpPatch("{id:guid}/active")]
    public async Task<ActionResult> SetActive(Guid id, SetActiveRequest request, CancellationToken ct)
    {
        return (await _bills.SetActive(CurrentUserId, id, request, ct)).ToActionResult();
    }

    [HttpPost("from-templates")]
    public async Task<ActionResult<IReadOnlyList<UserBillDto>>> FromTemplates(AddFromTemplatesRequest request, CancellationToken ct)
    {
        return (await _bills.AddFromTemplates(CurrentUserId, request, ct)).ToActionResult();
    }
}
