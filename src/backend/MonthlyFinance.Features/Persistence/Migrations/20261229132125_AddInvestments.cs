using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MonthlyFinance.Features.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261229132125_AddInvestments : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "Institution",
            table: "UserBills",
            type: "nvarchar(100)",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "RateText",
            table: "UserBills",
            type: "nvarchar(50)",
            maxLength: 50,
            nullable: true);

        migrationBuilder.AddColumn<bool>(
            name: "IsInvestment",
            table: "BillCategories",
            type: "bit",
            nullable: false,
            defaultValue: false);

        migrationBuilder.CreateTable(
            name: "Withdrawals",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                MonthlyBillId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                Date = table.Column<DateOnly>(type: "date", nullable: false),
                Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Withdrawals", x => x.Id);
                table.ForeignKey(
                    name: "FK_Withdrawals_MonthlyBills_MonthlyBillId",
                    column: x => x.MonthlyBillId,
                    principalTable: "MonthlyBills",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 1,
            column: "IsInvestment",
            value: false);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 2,
            column: "IsInvestment",
            value: false);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 3,
            column: "IsInvestment",
            value: false);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 4,
            column: "IsInvestment",
            value: false);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 5,
            column: "IsInvestment",
            value: false);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 6,
            column: "IsInvestment",
            value: false);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 7,
            column: "IsInvestment",
            value: false);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 8,
            column: "IsInvestment",
            value: false);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 9,
            column: "IsInvestment",
            value: false);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 10,
            column: "IsInvestment",
            value: false);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 11,
            column: "IsInvestment",
            value: false);

        migrationBuilder.InsertData(
            table: "BillCategories",
            columns: new[] { "Id", "IsActive", "IsInvestment", "Name", "SortOrder" },
            values: new object[] { 13, true, true, "Investimentos", 12 });

        migrationBuilder.CreateIndex(
            name: "IX_Withdrawals_MonthlyBillId",
            table: "Withdrawals",
            column: "MonthlyBillId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "Withdrawals");

        migrationBuilder.DeleteData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 13);

        migrationBuilder.DropColumn(
            name: "Institution",
            table: "UserBills");

        migrationBuilder.DropColumn(
            name: "RateText",
            table: "UserBills");

        migrationBuilder.DropColumn(
            name: "IsInvestment",
            table: "BillCategories");
    }
}
