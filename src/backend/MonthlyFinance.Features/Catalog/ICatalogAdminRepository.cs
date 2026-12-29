namespace MonthlyFinance.Features.Catalog;

public interface ICatalogAdminRepository
{
    Task<BillCategory?> GetCategoryAsync(int id, CancellationToken ct);

    Task<PaymentMethod?> GetPaymentMethodAsync(int id, CancellationToken ct);

    Task<Card?> GetCardAsync(int id, CancellationToken ct);

    Task<OperationType?> GetOperationTypeAsync(int id, CancellationToken ct);

    Task<BillTemplate?> GetTemplateAsync(int id, CancellationToken ct);

    Task<bool> CategoryNameExistsAsync(string name, int? exceptId, CancellationToken ct);

    Task<bool> PaymentMethodNameExistsAsync(string name, int? exceptId, CancellationToken ct);

    Task<bool> CardNameExistsAsync(string name, int? exceptId, CancellationToken ct);

    Task<bool> OperationTypeNameExistsAsync(string name, int? exceptId, CancellationToken ct);

    Task<bool> TemplateNameExistsAsync(string name, int? exceptId, CancellationToken ct);

    Task<int> NextCategoryIdAsync(CancellationToken ct);

    Task<int> NextPaymentMethodIdAsync(CancellationToken ct);

    Task<int> NextCardIdAsync(CancellationToken ct);

    Task<int> NextOperationTypeIdAsync(CancellationToken ct);

    Task<int> NextTemplateIdAsync(CancellationToken ct);

    void Add(BillCategory category);

    void Add(PaymentMethod method);

    void Add(Card card);

    void Add(OperationType operationType);

    void Add(BillTemplate template);

    Task SaveAsync(CancellationToken ct);
}
