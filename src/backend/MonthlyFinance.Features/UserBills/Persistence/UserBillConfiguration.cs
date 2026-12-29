using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace MonthlyFinance.Features.UserBills;

public class UserBillConfiguration : IEntityTypeConfiguration<UserBill>
{
    public void Configure(EntityTypeBuilder<UserBill> builder)
    {
        builder.ToTable("UserBills");
        builder.HasKey(b => b.Id);
        builder.Property(b => b.Name).HasMaxLength(100).IsRequired();
        builder.Property(b => b.Notes).HasMaxLength(500);
        builder.Property(b => b.Institution).HasMaxLength(100);
        builder.Property(b => b.RateText).HasMaxLength(50);
        builder.Property(b => b.DefaultAmount).HasColumnType("decimal(18,2)");
        builder.HasIndex(b => new { b.UserId, b.IsActive });
        builder.HasIndex(b => new { b.UserId, b.BillTemplateId }).IsUnique().HasFilter("[BillTemplateId] IS NOT NULL");
        builder.HasOne<User>().WithMany().HasForeignKey(b => b.UserId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<BillCategory>().WithMany().HasForeignKey(b => b.BillCategoryId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<BillTemplate>().WithMany().HasForeignKey(b => b.BillTemplateId).OnDelete(DeleteBehavior.Restrict);
    }
}
