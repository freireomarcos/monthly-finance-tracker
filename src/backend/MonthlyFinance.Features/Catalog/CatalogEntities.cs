namespace MonthlyFinance.Features.Catalog;

public interface ICatalogItem
{
    int Id { get; set; }
    string Name { get; set; }
    bool IsActive { get; set; }
}

public class BillCategory : ICatalogItem
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsInvestment { get; set; }
}

public class PaymentMethod : ICatalogItem
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}

public class Card : ICatalogItem
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}

public class OperationType : ICatalogItem
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}

public class BillTemplate : ICatalogItem
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int BillCategoryId { get; set; }
    public decimal DefaultAmount { get; set; }
    public bool IsActive { get; set; } = true;
}
