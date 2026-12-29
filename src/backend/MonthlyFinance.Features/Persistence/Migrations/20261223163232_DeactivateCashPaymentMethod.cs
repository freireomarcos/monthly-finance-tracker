using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MonthlyFinance.Features.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223163232_DeactivateCashPaymentMethod : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.UpdateData(
            table: "PaymentMethods",
            keyColumn: "Id",
            keyValue: 4,
            column: "IsActive",
            value: false);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.UpdateData(
            table: "PaymentMethods",
            keyColumn: "Id",
            keyValue: 4,
            column: "IsActive",
            value: true);
    }
}
