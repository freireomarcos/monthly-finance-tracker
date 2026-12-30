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
    private readonly MonthlyBillsHandler _bills;
    private readonly IncomesHandler _incomes;
    private readonly ReportsHandler _reports;

    public MonthsController(MonthlyBillsHandler bills, IncomesHandler incomes, ReportsHandler reports)
    {
        _bills = bills;
        _incomes = incomes;
        _reports = reports;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<MonthSummaryDto>>> List(CancellationToken ct)
    {
        return (await _bills.List(CurrentUserId, ct)).ToActionResult();
    }

    [HttpGet("{competence}")]
    public async Task<ActionResult<MonthDetailDto>> Get(string competence, CancellationToken ct)
    {
        return TryParseCompetence(competence, out var date)
            ? (await _bills.Get(CurrentUserId, date, ct)).ToActionResult()
            : InvalidCompetence();
    }

    [HttpPost("open")]
    public async Task<ActionResult<DateOnly>> Open(CancellationToken ct)
    {
        return (await _bills.Open(CurrentUserId, ct)).ToActionResult();
    }

    [HttpPost("{competence}/bills")]
    public async Task<ActionResult> AddBill(string competence, AddMonthlyBillRequest request, CancellationToken ct)
    {
        return TryParseCompetence(competence, out var date)
            ? (await _bills.AddBill(CurrentUserId, date, request, ct)).ToActionResult()
            : InvalidCompetence();
    }

    [HttpPost("{competence}/one-off-bills")]
    public async Task<ActionResult> AddOneOffBill(string competence, AddOneOffBillRequest request, CancellationToken ct)
    {
        return TryParseCompetence(competence, out var date)
            ? (await _bills.AddOneOffBill(CurrentUserId, date, request, ct)).ToActionResult()
            : InvalidCompetence();
    }

    [HttpPost("{competence}/incomes")]
    public async Task<ActionResult> AddIncome(string competence, IncomeRequest request, CancellationToken ct)
    {
        return TryParseCompetence(competence, out var date)
            ? (await _incomes.Create(CurrentUserId, date, request, ct)).ToActionResult()
            : InvalidCompetence();
    }

    [HttpGet("{competence}/report")]
    public async Task<ActionResult> Report(string competence, CancellationToken ct)
    {
        if (!TryParseCompetence(competence, out var date))
        {
            return InvalidCompetence();
        }

        var result = await _reports.MonthPdf(CurrentUserId, date, ct);
        return result.IsFailure
            ? ((Result)result).ToActionResult()
            : File(result.Value.Content, "application/pdf", result.Value.FileName);
    }

    [HttpGet("{competence}/categories")]
    public async Task<ActionResult<IReadOnlyList<CategoryReportLineDto>>> Categories(string competence, CancellationToken ct)
    {
        return TryParseCompetence(competence, out var date)
            ? (await _reports.Categories(CurrentUserId, date, ct)).ToActionResult()
            : InvalidCompetence();
    }
}
