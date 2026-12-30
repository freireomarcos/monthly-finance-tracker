namespace MonthlyFinance.Contracts.Dtos;

public sealed record BillCategoryDto(int Id, string Name, int SortOrder, bool IsActive, bool IsInvestment = false);

public sealed record PaymentMethodDto(int Id, string Name, bool IsActive);

public sealed record BillTemplateDto(int Id, string Name, int BillCategoryId, decimal DefaultAmount, bool IsActive);

public sealed record CatalogDto(
    IReadOnlyList<BillCategoryDto> Categories,
    IReadOnlyList<PaymentMethodDto> PaymentMethods,
    IReadOnlyList<BillTemplateDto> Templates);

public sealed record BillCategoryRequest(string Name, int SortOrder, bool IsInvestment = false);

public sealed record PaymentMethodRequest(string Name);

public sealed record BillTemplateRequest(string Name, int BillCategoryId, decimal DefaultAmount);
