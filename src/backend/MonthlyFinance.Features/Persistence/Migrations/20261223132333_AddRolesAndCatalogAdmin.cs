using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace MonthlyFinance.Features.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223132333_AddRolesAndCatalogAdmin : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<bool>(
            name: "IsActive",
            table: "PaymentMethods",
            type: "bit",
            nullable: false,
            defaultValue: false);

        migrationBuilder.AddColumn<bool>(
            name: "IsActive",
            table: "BillTemplates",
            type: "bit",
            nullable: false,
            defaultValue: false);

        migrationBuilder.AddColumn<bool>(
            name: "IsActive",
            table: "BillCategories",
            type: "bit",
            nullable: false,
            defaultValue: false);

        migrationBuilder.CreateTable(
            name: "Roles",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false),
                Name = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Roles", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "UserRoles",
            columns: table => new
            {
                UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Role = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_UserRoles", x => new { x.UserId, x.Role });
                table.ForeignKey(
                    name: "FK_UserRoles_Roles_Role",
                    column: x => x.Role,
                    principalTable: "Roles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_UserRoles_Users_UserId",
                    column: x => x.UserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 1,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 2,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 3,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 4,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 5,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 6,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 7,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 8,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 9,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillCategories",
            keyColumn: "Id",
            keyValue: 10,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 1,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 2,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 3,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 4,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 5,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 6,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 7,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 8,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 9,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 10,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 11,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "BillTemplates",
            keyColumn: "Id",
            keyValue: 12,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "PaymentMethods",
            keyColumn: "Id",
            keyValue: 1,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "PaymentMethods",
            keyColumn: "Id",
            keyValue: 2,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "PaymentMethods",
            keyColumn: "Id",
            keyValue: 3,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "PaymentMethods",
            keyColumn: "Id",
            keyValue: 4,
            column: "IsActive",
            value: true);

        migrationBuilder.UpdateData(
            table: "PaymentMethods",
            keyColumn: "Id",
            keyValue: 5,
            column: "IsActive",
            value: true);

        migrationBuilder.InsertData(
            table: "Roles",
            columns: new[] { "Id", "Name" },
            values: new object[,]
            {
                { 1, "User" },
                { 2, "Administrator" }
            });

        migrationBuilder.Sql("UPDATE BillCategories SET IsActive = 1; UPDATE PaymentMethods SET IsActive = 1; UPDATE BillTemplates SET IsActive = 1;");
        migrationBuilder.Sql("INSERT INTO UserRoles (UserId, Role) SELECT Id, 1 FROM Users;");

        migrationBuilder.CreateIndex(
            name: "IX_UserRoles_Role",
            table: "UserRoles",
            column: "Role");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "UserRoles");

        migrationBuilder.DropTable(
            name: "Roles");

        migrationBuilder.DropColumn(
            name: "IsActive",
            table: "PaymentMethods");

        migrationBuilder.DropColumn(
            name: "IsActive",
            table: "BillTemplates");

        migrationBuilder.DropColumn(
            name: "IsActive",
            table: "BillCategories");
    }
}
