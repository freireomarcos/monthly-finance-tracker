namespace MonthlyFinance.Features.Catalog;

public static class CatalogSeed
{
    public static readonly BillCategory[] Categories =
    {
        new() { Id = 1, Name = "Moradia", SortOrder = 1 },
        new() { Id = 2, Name = "Contas de consumo", SortOrder = 2 },
        new() { Id = 3, Name = "Cartão de crédito", SortOrder = 3 },
        new() { Id = 4, Name = "Financiamentos", SortOrder = 4 },
        new() { Id = 5, Name = "Saúde", SortOrder = 5 },
        new() { Id = 6, Name = "Alimentação", SortOrder = 6 },
        new() { Id = 7, Name = "Transporte", SortOrder = 7 },
        new() { Id = 8, Name = "Educação", SortOrder = 8 },
        new() { Id = 9, Name = "Empresa", SortOrder = 9 },
        new() { Id = 10, Name = "Outros", SortOrder = 10 },
        new() { Id = 11, Name = "Dia a dia", SortOrder = 0 },
        new() { Id = 13, Name = "Investimentos", SortOrder = 12, IsInvestment = true }
    };

    public static readonly PaymentMethod[] PaymentMethods =
    {
        new() { Id = 1, Name = "PIX" },
        new() { Id = 2, Name = "Boleto" },
        new() { Id = 3, Name = "Débito" },
        new() { Id = 4, Name = "Dinheiro", IsActive = false },
        new() { Id = 5, Name = "Cartão de Crédito" }
    };

    public static readonly Card[] Cards =
    {
        new() { Id = 1, Name = "Outros" }
    };

    public static readonly OperationType[] OperationTypes =
    {
        new() { Id = 1, Name = "Pagamento direto" },
        new() { Id = 2, Name = "Pix no crédito" },
        new() { Id = 3, Name = "Compra convencional" },
        new() { Id = 4, Name = "Juros de rotativo" }
    };

    public static readonly BillTemplate[] Templates =
    {
        new() { Id = 1, Name = "Aluguel", BillCategoryId = 1 },
        new() { Id = 2, Name = "Condomínio", BillCategoryId = 1 },
        new() { Id = 3, Name = "Energia elétrica", BillCategoryId = 2 },
        new() { Id = 4, Name = "Água", BillCategoryId = 2 },
        new() { Id = 5, Name = "Internet", BillCategoryId = 2 },
        new() { Id = 6, Name = "Celular", BillCategoryId = 2 },
        new() { Id = 7, Name = "Plano de saúde", BillCategoryId = 5 },
        new() { Id = 8, Name = "Cartão de crédito", BillCategoryId = 3 },
        new() { Id = 9, Name = "Financiamento", BillCategoryId = 4 },
        new() { Id = 10, Name = "Escola", BillCategoryId = 8 },
        new() { Id = 11, Name = "Contador", BillCategoryId = 9 },
        new() { Id = 12, Name = "Mercado", BillCategoryId = 6 }
    };
}
