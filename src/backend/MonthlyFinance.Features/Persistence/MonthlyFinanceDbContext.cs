using MonthlyFinance.Features.Auth;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Incomes;
using MonthlyFinance.Features.MonthlyBills;
using MonthlyFinance.Features.UserBills;
using MonthlyFinance.Features.Users;
using Microsoft.EntityFrameworkCore;

namespace MonthlyFinance.Features.Persistence;

public class MonthlyFinanceDbContext : DbContext
{
    public MonthlyFinanceDbContext(DbContextOptions<MonthlyFinanceDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<BillCategory> BillCategories => Set<BillCategory>();
    public DbSet<PaymentMethod> PaymentMethods => Set<PaymentMethod>();
    public DbSet<BillTemplate> BillTemplates => Set<BillTemplate>();
    public DbSet<Card> Cards => Set<Card>();
    public DbSet<OperationType> OperationTypes => Set<OperationType>();
    public DbSet<UserBill> UserBills => Set<UserBill>();
    public DbSet<MonthlyBill> MonthlyBills => Set<MonthlyBill>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Withdrawal> Withdrawals => Set<Withdrawal>();
    public DbSet<Income> Incomes => Set<Income>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(MonthlyFinanceDbContext).Assembly);
    }
}
