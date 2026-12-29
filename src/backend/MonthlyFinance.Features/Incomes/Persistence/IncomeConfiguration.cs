using MonthlyFinance.Features.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace MonthlyFinance.Features.Incomes;

public class IncomeConfiguration : IEntityTypeConfiguration<Income>
{
    public void Configure(EntityTypeBuilder<Income> builder)
    {
        builder.ToTable("Incomes", table => table.HasCheckConstraint("CK_Incomes_Competence", "DAY([Competence]) = 1"));
        builder.HasKey(i => i.Id);
        builder.Property(i => i.Competence).HasColumnType("date");
        builder.Property(i => i.Description).HasMaxLength(200).IsRequired();
        builder.Property(i => i.Amount).HasColumnType("decimal(18,2)");
        builder.HasIndex(i => new { i.UserId, i.Competence });
        builder.HasOne<User>().WithMany().HasForeignKey(i => i.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}
