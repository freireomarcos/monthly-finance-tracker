using Dapper;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Persistence;

namespace MonthlyFinance.Features.Catalog;

public class CatalogReadAdapter : ICatalogReadPort
{
    private readonly ISqlConnectionFactory _connections;

    public CatalogReadAdapter(ISqlConnectionFactory connections)
    {
        _connections = connections;
    }

    public async Task<CatalogDto> GetAsync(CancellationToken ct)
    {
        const string sql = """
            SELECT Id, Name, SortOrder, IsActive, IsInvestment FROM BillCategories ORDER BY SortOrder, Name;
            SELECT Id, Name, IsActive FROM PaymentMethods ORDER BY Id;
            SELECT Id, Name, BillCategoryId, DefaultAmount, IsActive FROM BillTemplates ORDER BY Name;
            SELECT Id, Name, IsActive FROM Cards ORDER BY Name;
            SELECT Id, Name, IsActive FROM OperationTypes ORDER BY Id;
            """;

        using var connection = _connections.CreateConnection();
        using var grid = await connection.QueryMultipleAsync(new CommandDefinition(sql, cancellationToken: ct));
        var categories = (await grid.ReadAsync<BillCategoryDto>()).ToList();
        var methods = (await grid.ReadAsync<PaymentMethodDto>()).ToList();
        var templates = (await grid.ReadAsync<BillTemplateDto>()).ToList();
        var cards = (await grid.ReadAsync<CardDto>()).ToList();
        var operationTypes = (await grid.ReadAsync<OperationTypeDto>()).ToList();
        return new CatalogDto(categories, methods, templates, cards, operationTypes);
    }
}
