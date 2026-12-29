using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.UserBills;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api/user-bills")]
public class UserBillsController : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UserBillDto>>> List([FromServices] ListUserBillsHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, ct);
        return result.ToActionResult();
    }

    [HttpPost]
    public async Task<ActionResult<UserBillDto>> Create(UserBillRequest request, [FromServices] CreateUserBillHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, request, ct);
        return result.ToActionResult();
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult> Update(Guid id, UserBillRequest request, [FromServices] UpdateUserBillHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, id, request, ct);
        return result.ToActionResult();
    }

    [HttpPatch("{id:guid}/active")]
    public async Task<ActionResult> SetActive(Guid id, SetActiveRequest request, [FromServices] SetUserBillActiveHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, id, request, ct);
        return result.ToActionResult();
    }

    [HttpPost("from-templates")]
    public async Task<ActionResult<IReadOnlyList<UserBillDto>>> FromTemplates(AddFromTemplatesRequest request, [FromServices] AddUserBillsFromTemplatesHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, request, ct);
        return result.ToActionResult();
    }
}
