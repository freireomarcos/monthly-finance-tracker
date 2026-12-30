using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MonthlyFinance.Features.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261230134720_AddInvestmentOpenings : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "InvestmentOpenings",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UserBillId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                Date = table.Column<DateOnly>(type: "date", nullable: false),
                Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_InvestmentOpenings", x => x.Id);
                table.ForeignKey(
                    name: "FK_InvestmentOpenings_UserBills_UserBillId",
                    column: x => x.UserBillId,
                    principalTable: "UserBills",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_InvestmentOpenings_Users_UserId",
                    column: x => x.UserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_InvestmentOpenings_UserBillId",
            table: "InvestmentOpenings",
            column: "UserBillId");

        migrationBuilder.CreateIndex(
            name: "IX_InvestmentOpenings_UserId_UserBillId",
            table: "InvestmentOpenings",
            columns: new[] { "UserId", "UserBillId" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "InvestmentOpenings");
    }
}
