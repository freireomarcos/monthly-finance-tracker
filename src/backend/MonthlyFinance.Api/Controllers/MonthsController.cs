using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Incomes;
using MonthlyFinance.Features.MonthlyBills;
using MonthlyFinance.Features.Reports;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api/months")]
public class MonthsController : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<MonthSummaryDto>>> List([FromServices] ListMonthsHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, ct);
        return result.ToActionResult();
    }

    [HttpGet("{competence}")]
    public async Task<ActionResult<MonthDetailDto>> Get(string competence, [FromServices] GetMonthHandler handler, CancellationToken ct)
    {
        if (!TryParseCompetence(competence, out var date))
        {
            return InvalidCompetence();
        }

        var result = await handler.Handle(CurrentUserId, date, ct);
        return result.ToActionResult();
    }

    [HttpPost("open")]
    public async Task<ActionResult<DateOnly>> Open([FromServices] OpenMonthHandler handler, CancellationToken ct)
    {
        var result = await handler.Handle(CurrentUserId, ct);
        return result.ToActionResult();
    }

    [HttpPost("{competence}/bills")]
    public async Task<ActionResult> AddBill(string competence, AddMonthlyBillRequest request, [FromServices] AddMonthlyBillHandler handler, CancellationToken ct)
    {
        if (!TryParseCompetence(competence, out var date))
        {
            return InvalidCompetence();
        }

        var result = await handler.Handle(CurrentUserId, date, request, ct);
        return result.ToActionResult();
    }

    [HttpPost("{competence}/one-off-bills")]
    public async Task<ActionResult> AddOneOffBill(string competence, AddOneOffBillRequest request, [FromServices] AddOneOffBillHandler handler, CancellationToken ct)
    {
        if (!TryParseCompetence(competence, out var date))
        {
            return InvalidCompetence();
        }

        var result = await handler.Handle(CurrentUserId, date, request, ct);
        return result.ToActionResult();
    }

    [HttpPost("{competence}/incomes")]
    public async Task<ActionResult> AddIncome(string competence, IncomeRequest request, [FromServices] CreateIncomeHandler handler, CancellationToken ct)
    {
        if (!TryParseCompetence(competence, out var date))
        {
            return InvalidCompetence();
        }

        var result = await handler.Handle(CurrentUserId, date, request, ct);
        return result.ToActionResult();
    }

    [HttpGet("{competence}/report")]
    public async Task<ActionResult> Report(string competence, [FromServices] GetMonthReportHandler handler, CancellationToken ct)
    {
        if (!TryParseCompetence(competence, out var date))
        {
            return InvalidCompetence();
        }

        var result = await handler.Handle(CurrentUserId, date, ct);
        if (result.IsFailure)
        {
            return ((Result)result).ToActionResult();
        }

        return File(result.Value.Content, "application/pdf", result.Value.FileName);
    }

    [HttpGet("{competence}/categories")]
    public async Task<ActionResult<IReadOnlyList<CategoryReportLineDto>>> Categories(string competence, [FromServices] GetCategoryReportHandler handler, CancellationToken ct)
    {
        if (!TryParseCompetence(competence, out var date))
        {
            return InvalidCompetence();
        }

        var result = await handler.Handle(CurrentUserId, date, ct);
        return result.ToActionResult();
    }
}
