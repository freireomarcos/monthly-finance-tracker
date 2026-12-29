using MonthlyFinance.Contracts.Dtos;

namespace MonthlyFinance.Features.Catalog;

public static class CatalogDtoExtensions
{
    public static bool HasActiveCategory(this CatalogDto catalog, int id)
    {
        return catalog.Categories.Any(c => c.Id == id && c.IsActive);
    }

    public static bool HasActivePaymentMethod(this CatalogDto catalog, int id)
    {
        return catalog.PaymentMethods.Any(m => m.Id == id && m.IsActive);
    }
}
