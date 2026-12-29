using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace MonthlyFinance.Features.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223122756_InitialCreate : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "BillCategories",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false),
                Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                SortOrder = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_BillCategories", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "PaymentMethods",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false),
                Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_PaymentMethods", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "Users",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Email = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: false),
                Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                Active = table.Column<bool>(type: "bit", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                LastSignInAt = table.Column<DateTime>(type: "datetime2", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Users", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "BillTemplates",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false),
                Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                BillCategoryId = table.Column<int>(type: "int", nullable: false),
                DefaultAmount = table.Column<decimal>(type: "decimal(18,2)", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_BillTemplates", x => x.Id);
                table.ForeignKey(
                    name: "FK_BillTemplates_BillCategories_BillCategoryId",
                    column: x => x.BillCategoryId,
                    principalTable: "BillCategories",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Incomes",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Competence = table.Column<DateOnly>(type: "date", nullable: false),
                Description = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                IsReceived = table.Column<bool>(type: "bit", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Incomes", x => x.Id);
                table.CheckConstraint("CK_Incomes_Competence", "DAY([Competence]) = 1");
                table.ForeignKey(
                    name: "FK_Incomes_Users_UserId",
                    column: x => x.UserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "RefreshTokens",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                FamilyId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TokenHash = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                ExpiresAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                RevokedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_RefreshTokens", x => x.Id);
                table.ForeignKey(
                    name: "FK_RefreshTokens_Users_UserId",
                    column: x => x.UserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "UserBills",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                BillTemplateId = table.Column<int>(type: "int", nullable: true),
                BillCategoryId = table.Column<int>(type: "int", nullable: false),
                Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                DefaultAmount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                IsActive = table.Column<bool>(type: "bit", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_UserBills", x => x.Id);
                table.ForeignKey(
                    name: "FK_UserBills_BillCategories_BillCategoryId",
                    column: x => x.BillCategoryId,
                    principalTable: "BillCategories",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_UserBills_BillTemplates_BillTemplateId",
                    column: x => x.BillTemplateId,
                    principalTable: "BillTemplates",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_UserBills_Users_UserId",
                    column: x => x.UserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "MonthlyBills",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                UserBillId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Competence = table.Column<DateOnly>(type: "date", nullable: false),
                PlannedAmount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_MonthlyBills", x => x.Id);
                table.CheckConstraint("CK_MonthlyBills_Competence", "DAY([Competence]) = 1");
                table.ForeignKey(
                    name: "FK_MonthlyBills_UserBills_UserBillId",
                    column: x => x.UserBillId,
                    principalTable: "UserBills",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_MonthlyBills_Users_UserId",
                    column: x => x.UserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Payments",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                MonthlyBillId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                PaidAt = table.Column<DateOnly>(type: "date", nullable: false),
                PaymentMethodId = table.Column<int>(type: "int", nullable: false),
                Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Payments", x => x.Id);
                table.ForeignKey(
                    name: "FK_Payments_MonthlyBills_MonthlyBillId",
                    column: x => x.MonthlyBillId,
                    principalTable: "MonthlyBills",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Payments_PaymentMethods_PaymentMethodId",
                    column: x => x.PaymentMethodId,
                    principalTable: "PaymentMethods",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.InsertData(
            table: "BillCategories",
            columns: new[] { "Id", "Name", "SortOrder" },
            values: new object[,]
            {
                { 1, "Moradia", 1 },
                { 2, "Contas de consumo", 2 },
                { 3, "Cartão de crédito", 3 },
                { 4, "Financiamentos", 4 },
                { 5, "Saúde", 5 },
                { 6, "Alimentação", 6 },
                { 7, "Transporte", 7 },
                { 8, "Educação", 8 },
                { 9, "Empresa", 9 },
                { 10, "Outros", 10 }
            });

        migrationBuilder.InsertData(
            table: "PaymentMethods",
            columns: new[] { "Id", "Name" },
            values: new object[,]
            {
                { 1, "PIX" },
                { 2, "Boleto" },
                { 3, "Débito" },
                { 4, "Dinheiro" },
                { 5, "Cartão de crédito" }
            });

        migrationBuilder.InsertData(
            table: "BillTemplates",
            columns: new[] { "Id", "BillCategoryId", "DefaultAmount", "Name" },
            values: new object[,]
            {
                { 1, 1, 0m, "Aluguel" },
                { 2, 1, 0m, "Condomínio" },
                { 3, 2, 0m, "Energia elétrica" },
                { 4, 2, 0m, "Água" },
                { 5, 2, 0m, "Internet" },
                { 6, 2, 0m, "Celular" },
                { 7, 5, 0m, "Plano de saúde" },
                { 8, 3, 0m, "Cartão de crédito" },
                { 9, 4, 0m, "Financiamento" },
                { 10, 8, 0m, "Escola" },
                { 11, 9, 0m, "Contador" },
                { 12, 6, 0m, "Mercado" }
            });

        migrationBuilder.CreateIndex(
            name: "IX_BillCategories_Name",
            table: "BillCategories",
            column: "Name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_BillTemplates_BillCategoryId",
            table: "BillTemplates",
            column: "BillCategoryId");

        migrationBuilder.CreateIndex(
            name: "IX_BillTemplates_Name",
            table: "BillTemplates",
            column: "Name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Incomes_UserId_Competence",
            table: "Incomes",
            columns: new[] { "UserId", "Competence" });

        migrationBuilder.CreateIndex(
            name: "IX_MonthlyBills_UserBillId_Competence",
            table: "MonthlyBills",
            columns: new[] { "UserBillId", "Competence" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_MonthlyBills_UserId_Competence",
            table: "MonthlyBills",
            columns: new[] { "UserId", "Competence" });

        migrationBuilder.CreateIndex(
            name: "IX_PaymentMethods_Name",
            table: "PaymentMethods",
            column: "Name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Payments_MonthlyBillId",
            table: "Payments",
            column: "MonthlyBillId");

        migrationBuilder.CreateIndex(
            name: "IX_Payments_PaymentMethodId",
            table: "Payments",
            column: "PaymentMethodId");

        migrationBuilder.CreateIndex(
            name: "IX_RefreshTokens_ExpiresAt",
            table: "RefreshTokens",
            column: "ExpiresAt");

        migrationBuilder.CreateIndex(
            name: "IX_RefreshTokens_FamilyId",
            table: "RefreshTokens",
            column: "FamilyId");

        migrationBuilder.CreateIndex(
            name: "IX_RefreshTokens_TokenHash",
            table: "RefreshTokens",
            column: "TokenHash",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_RefreshTokens_UserId",
            table: "RefreshTokens",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_UserBills_BillCategoryId",
            table: "UserBills",
            column: "BillCategoryId");

        migrationBuilder.CreateIndex(
            name: "IX_UserBills_BillTemplateId",
            table: "UserBills",
            column: "BillTemplateId");

        migrationBuilder.CreateIndex(
            name: "IX_UserBills_UserId_BillTemplateId",
            table: "UserBills",
            columns: new[] { "UserId", "BillTemplateId" },
            unique: true,
            filter: "[BillTemplateId] IS NOT NULL");

        migrationBuilder.CreateIndex(
            name: "IX_UserBills_UserId_IsActive",
            table: "UserBills",
            columns: new[] { "UserId", "IsActive" });

        migrationBuilder.CreateIndex(
            name: "IX_Users_Email",
            table: "Users",
            column: "Email",
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "Incomes");

        migrationBuilder.DropTable(
            name: "Payments");

        migrationBuilder.DropTable(
            name: "RefreshTokens");

        migrationBuilder.DropTable(
            name: "MonthlyBills");

        migrationBuilder.DropTable(
            name: "PaymentMethods");

        migrationBuilder.DropTable(
            name: "UserBills");

        migrationBuilder.DropTable(
            name: "BillTemplates");

        migrationBuilder.DropTable(
            name: "Users");

        migrationBuilder.DropTable(
            name: "BillCategories");
    }
}
