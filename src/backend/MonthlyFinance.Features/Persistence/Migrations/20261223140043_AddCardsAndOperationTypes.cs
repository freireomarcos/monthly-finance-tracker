using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace MonthlyFinance.Features.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223140043_AddCardsAndOperationTypes : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Cards",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false),
                Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                IsActive = table.Column<bool>(type: "bit", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Cards", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "OperationTypes",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false),
                Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                IsActive = table.Column<bool>(type: "bit", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_OperationTypes", x => x.Id);
            });

        migrationBuilder.InsertData(
            table: "BillCategories",
            columns: new[] { "Id", "IsActive", "Name", "SortOrder" },
            values: new object[] { 11, true, "Dia a dia", 0 });

        migrationBuilder.InsertData(
            table: "Cards",
            columns: new[] { "Id", "IsActive", "Name" },
            values: new object[] { 1, true, "Outros" });

        migrationBuilder.InsertData(
            table: "OperationTypes",
            columns: new[] { "Id", "IsActive", "Name" },
            values: new object[,]
            {
                { 1, true, "Pagamento direto" },
                { 2, true, "Pix no crédito" },
                { 3, true, "Compra convencional" },
                { 4, true, "Juros de rotativo" }
            });

        migrationBuilder.UpdateData(
            table: "PaymentMethods",
            keyColumn: "Id",
            keyValue: 5,
            column: "Name",
            value: "Cartão de Crédito");

        migrationBuilder.CreateIndex(
            name: "IX_Cards_Name",
            table: "Cards",
            column: "Name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_OperationTypes_Name",
            table: "OperationTypes",
            column: "Name",
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "Cards");

        migrationBuilder.DropTable(
            name: "OperationTypes");

        migrationBuilder.DeleteData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 11);

        migrationBuilder.UpdateData(
            table: "PaymentMethods",
            keyColumn: "Id",
            keyValue: 5,
            column: "Name",
            value: "Cartão de crédito");
    }
}
