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
    private readonly CatalogHandler _catalog;

    public AdminCatalogController(CatalogHandler catalog)
    {
        _catalog = catalog;
    }

    [HttpPost("bill-categories")]
    public async Task<ActionResult> CreateCategory(BillCategoryRequest request, CancellationToken ct)
    {
        return (await _catalog.CreateCategory(request, ct)).ToActionResult();
    }

    [HttpPut("bill-categories/{id:int}")]
    public async Task<ActionResult> UpdateCategory(int id, BillCategoryRequest request, CancellationToken ct)
    {
        return (await _catalog.UpdateCategory(id, request, ct)).ToActionResult();
    }

    [HttpPatch("bill-categories/{id:int}/active")]
    public async Task<ActionResult> SetCategoryActive(int id, SetActiveRequest request, CancellationToken ct)
    {
        return (await _catalog.SetActive<BillCategory>(id, request, ct)).ToActionResult();
    }

    [HttpPost("payment-methods")]
    public async Task<ActionResult> CreatePaymentMethod(PaymentMethodRequest request, CancellationToken ct)
    {
        return (await _catalog.CreatePaymentMethod(request, ct)).ToActionResult();
    }

    [HttpPut("payment-methods/{id:int}")]
    public async Task<ActionResult> UpdatePaymentMethod(int id, PaymentMethodRequest request, CancellationToken ct)
    {
        return (await _catalog.UpdatePaymentMethod(id, request, ct)).ToActionResult();
    }

    [HttpPatch("payment-methods/{id:int}/active")]
    public async Task<ActionResult> SetPaymentMethodActive(int id, SetActiveRequest request, CancellationToken ct)
    {
        return (await _catalog.SetActive<PaymentMethod>(id, request, ct)).ToActionResult();
    }

    [HttpPost("cards")]
    public async Task<ActionResult> CreateCard(CardRequest request, CancellationToken ct)
    {
        return (await _catalog.CreateCard(request, ct)).ToActionResult();
    }

    [HttpPut("cards/{id:int}")]
    public async Task<ActionResult> UpdateCard(int id, CardRequest request, CancellationToken ct)
    {
        return (await _catalog.UpdateCard(id, request, ct)).ToActionResult();
    }

    [HttpPatch("cards/{id:int}/active")]
    public async Task<ActionResult> SetCardActive(int id, SetActiveRequest request, CancellationToken ct)
    {
        return (await _catalog.SetActive<Card>(id, request, ct)).ToActionResult();
    }

    [HttpPost("operation-types")]
    public async Task<ActionResult> CreateOperationType(OperationTypeRequest request, CancellationToken ct)
    {
        return (await _catalog.CreateOperationType(request, ct)).ToActionResult();
    }

    [HttpPut("operation-types/{id:int}")]
    public async Task<ActionResult> UpdateOperationType(int id, OperationTypeRequest request, CancellationToken ct)
    {
        return (await _catalog.UpdateOperationType(id, request, ct)).ToActionResult();
    }

    [HttpPatch("operation-types/{id:int}/active")]
    public async Task<ActionResult> SetOperationTypeActive(int id, SetActiveRequest request, CancellationToken ct)
    {
        return (await _catalog.SetActive<OperationType>(id, request, ct)).ToActionResult();
    }

    [HttpPost("bill-templates")]
    public async Task<ActionResult> CreateTemplate(BillTemplateRequest request, CancellationToken ct)
    {
        return (await _catalog.CreateTemplate(request, ct)).ToActionResult();
    }

    [HttpPut("bill-templates/{id:int}")]
    public async Task<ActionResult> UpdateTemplate(int id, BillTemplateRequest request, CancellationToken ct)
    {
        return (await _catalog.UpdateTemplate(id, request, ct)).ToActionResult();
    }

    [HttpPatch("bill-templates/{id:int}/active")]
    public async Task<ActionResult> SetTemplateActive(int id, SetActiveRequest request, CancellationToken ct)
    {
        return (await _catalog.SetActive<BillTemplate>(id, request, ct)).ToActionResult();
    }
}
