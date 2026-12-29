using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace MonthlyFinance.Features.Persistence;

public class MonthlyFinanceDbContextFactory : IDesignTimeDbContextFactory<MonthlyFinanceDbContext>
{
    public MonthlyFinanceDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<MonthlyFinanceDbContext>();
        optionsBuilder.UseSqlServer("Server=localhost\\SQLPESSOAL;Database=MonthlyFinance;Trusted_Connection=True;TrustServerCertificate=True");
        return new MonthlyFinanceDbContext(optionsBuilder.Options);
    }
}
