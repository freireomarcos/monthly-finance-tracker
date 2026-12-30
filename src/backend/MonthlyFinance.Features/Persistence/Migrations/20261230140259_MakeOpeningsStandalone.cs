using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MonthlyFinance.Features.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261230140259_MakeOpeningsStandalone : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_InvestmentOpenings_UserBills_UserBillId",
            table: "InvestmentOpenings");

        migrationBuilder.DropIndex(
            name: "IX_InvestmentOpenings_UserBillId",
            table: "InvestmentOpenings");

        migrationBuilder.DropIndex(
            name: "IX_InvestmentOpenings_UserId_UserBillId",
            table: "InvestmentOpenings");

        migrationBuilder.DropColumn(
            name: "UserBillId",
            table: "InvestmentOpenings");

        migrationBuilder.AddColumn<string>(
            name: "Institution",
            table: "InvestmentOpenings",
            type: "nvarchar(100)",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Name",
            table: "InvestmentOpenings",
            type: "nvarchar(100)",
            maxLength: 100,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "RateText",
            table: "InvestmentOpenings",
            type: "nvarchar(50)",
            maxLength: 50,
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "IX_InvestmentOpenings_UserId",
            table: "InvestmentOpenings",
            column: "UserId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(
            name: "IX_InvestmentOpenings_UserId",
            table: "InvestmentOpenings");

        migrationBuilder.DropColumn(
            name: "Institution",
            table: "InvestmentOpenings");

        migrationBuilder.DropColumn(
            name: "Name",
            table: "InvestmentOpenings");

        migrationBuilder.DropColumn(
            name: "RateText",
            table: "InvestmentOpenings");

        migrationBuilder.AddColumn<Guid>(
            name: "UserBillId",
            table: "InvestmentOpenings",
            type: "uniqueidentifier",
            nullable: false,
            defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

        migrationBuilder.CreateIndex(
            name: "IX_InvestmentOpenings_UserBillId",
            table: "InvestmentOpenings",
            column: "UserBillId");

        migrationBuilder.CreateIndex(
            name: "IX_InvestmentOpenings_UserId_UserBillId",
            table: "InvestmentOpenings",
            columns: new[] { "UserId", "UserBillId" });

        migrationBuilder.AddForeignKey(
            name: "FK_InvestmentOpenings_UserBills_UserBillId",
            table: "InvestmentOpenings",
            column: "UserBillId",
            principalTable: "UserBills",
            principalColumn: "Id",
            onDelete: ReferentialAction.Restrict);
    }
}
