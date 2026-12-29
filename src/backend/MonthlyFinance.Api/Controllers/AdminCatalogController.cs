using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Contracts.Rules;
using MonthlyFinance.Features.Catalog;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api/admin")]
[Authorize(Roles = AppRoles.Administrator)]
public class AdminCatalogController : ApiControllerBase
{
    [HttpPost("bill-categories")]
    public async Task<ActionResult> CreateCategory(BillCategoryRequest request, [FromServices] CreateBillCategoryHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(request, ct)).ToActionResult();
    }

    [HttpPut("bill-categories/{id:int}")]
    public async Task<ActionResult> UpdateCategory(int id, BillCategoryRequest request, [FromServices] UpdateBillCategoryHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(id, request, ct)).ToActionResult();
    }

    [HttpPatch("bill-categories/{id:int}/active")]
    public async Task<ActionResult> SetCategoryActive(int id, SetActiveRequest request, [FromServices] SetBillCategoryActiveHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(id, request, ct)).ToActionResult();
    }

    [HttpPost("payment-methods")]
    public async Task<ActionResult> CreatePaymentMethod(PaymentMethodRequest request, [FromServices] CreatePaymentMethodHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(request, ct)).ToActionResult();
    }

    [HttpPut("payment-methods/{id:int}")]
    public async Task<ActionResult> UpdatePaymentMethod(int id, PaymentMethodRequest request, [FromServices] UpdatePaymentMethodHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(id, request, ct)).ToActionResult();
    }

    [HttpPatch("payment-methods/{id:int}/active")]
    public async Task<ActionResult> SetPaymentMethodActive(int id, SetActiveRequest request, [FromServices] SetPaymentMethodActiveHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(id, request, ct)).ToActionResult();
    }

    [HttpPost("cards")]
    public async Task<ActionResult> CreateCard(CardRequest request, [FromServices] CreateCardHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(request, ct)).ToActionResult();
    }

    [HttpPut("cards/{id:int}")]
    public async Task<ActionResult> UpdateCard(int id, CardRequest request, [FromServices] UpdateCardHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(id, request, ct)).ToActionResult();
    }

    [HttpPatch("cards/{id:int}/active")]
    public async Task<ActionResult> SetCardActive(int id, SetActiveRequest request, [FromServices] SetCardActiveHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(id, request, ct)).ToActionResult();
    }

    [HttpPost("operation-types")]
    public async Task<ActionResult> CreateOperationType(OperationTypeRequest request, [FromServices] CreateOperationTypeHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(request, ct)).ToActionResult();
    }

    [HttpPut("operation-types/{id:int}")]
    public async Task<ActionResult> UpdateOperationType(int id, OperationTypeRequest request, [FromServices] UpdateOperationTypeHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(id, request, ct)).ToActionResult();
    }

    [HttpPatch("operation-types/{id:int}/active")]
    public async Task<ActionResult> SetOperationTypeActive(int id, SetActiveRequest request, [FromServices] SetOperationTypeActiveHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(id, request, ct)).ToActionResult();
    }

    [HttpPost("bill-templates")]
    public async Task<ActionResult> CreateTemplate(BillTemplateRequest request, [FromServices] CreateBillTemplateHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(request, ct)).ToActionResult();
    }

    [HttpPut("bill-templates/{id:int}")]
    public async Task<ActionResult> UpdateTemplate(int id, BillTemplateRequest request, [FromServices] UpdateBillTemplateHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(id, request, ct)).ToActionResult();
    }

    [HttpPatch("bill-templates/{id:int}/active")]
    public async Task<ActionResult> SetTemplateActive(int id, SetActiveRequest request, [FromServices] SetBillTemplateActiveHandler handler, CancellationToken ct)
    {
        return (await handler.Handle(id, request, ct)).ToActionResult();
    }
}
