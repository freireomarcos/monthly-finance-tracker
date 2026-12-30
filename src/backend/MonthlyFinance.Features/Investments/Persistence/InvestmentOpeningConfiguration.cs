using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MonthlyFinance.Features.Users;

namespace MonthlyFinance.Features.Investments;

public class InvestmentOpeningConfiguration : IEntityTypeConfiguration<InvestmentOpening>
{
    public void Configure(EntityTypeBuilder<InvestmentOpening> builder)
    {
        builder.ToTable("InvestmentOpenings");
        builder.HasKey(o => o.Id);
        builder.Property(o => o.Name).HasMaxLength(100).IsRequired();
        builder.Property(o => o.Institution).HasMaxLength(100);
        builder.Property(o => o.RateText).HasMaxLength(50);
        builder.Property(o => o.Amount).HasColumnType("decimal(18,2)");
        builder.Property(o => o.Date).HasColumnType("date");
        builder.Property(o => o.Notes).HasMaxLength(500);
        builder.HasIndex(o => o.UserId);
        builder.HasOne<User>().WithMany().HasForeignKey(o => o.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}
