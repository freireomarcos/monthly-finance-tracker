using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MonthlyFinance.Features.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223181109_AddUserBillDueDay : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "DueDay",
            table: "UserBills",
            type: "int",
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "DueDay",
            table: "UserBills");
    }
}
