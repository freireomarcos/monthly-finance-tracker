using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MonthlyFinance.Features.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261229173136_AddOneOffBills : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<bool>(
            name: "IsOneOff",
            table: "UserBills",
            type: "bit",
            nullable: false,
            defaultValue: false);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "IsOneOff",
            table: "UserBills");
    }
}
