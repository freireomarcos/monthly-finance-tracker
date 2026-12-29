using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.UserBills;
using MonthlyFinance.Features.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace MonthlyFinance.Features.MonthlyBills;

public class MonthlyBillConfiguration : IEntityTypeConfiguration<MonthlyBill>
{
    public void Configure(EntityTypeBuilder<MonthlyBill> builder)
    {
        builder.ToTable("MonthlyBills", table => table.HasCheckConstraint("CK_MonthlyBills_Competence", "DAY([Competence]) = 1"));
        builder.HasKey(b => b.Id);
        builder.Property(b => b.Competence).HasColumnType("date");
        builder.Property(b => b.PlannedAmount).HasColumnType("decimal(18,2)");
        builder.Property(b => b.Notes).HasMaxLength(500);
        builder.HasIndex(b => new { b.UserBillId, b.Competence }).IsUnique();
        builder.HasIndex(b => new { b.UserId, b.Competence });
        builder.HasOne<User>().WithMany().HasForeignKey(b => b.UserId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(b => b.UserBill).WithMany().HasForeignKey(b => b.UserBillId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(b => b.Payments).WithOne().HasForeignKey(p => p.MonthlyBillId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(b => b.Withdrawals).WithOne().HasForeignKey(w => w.MonthlyBillId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class PaymentConfiguration : IEntityTypeConfiguration<Payment>
{
    public void Configure(EntityTypeBuilder<Payment> builder)
    {
        builder.ToTable("Payments");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Amount).HasColumnType("decimal(18,2)");
        builder.Property(p => p.PaidAt).HasColumnType("date");
        builder.Property(p => p.Notes).HasMaxLength(500);
        builder.HasIndex(p => p.MonthlyBillId);
        builder.HasOne<PaymentMethod>().WithMany().HasForeignKey(p => p.PaymentMethodId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class WithdrawalConfiguration : IEntityTypeConfiguration<Withdrawal>
{
    public void Configure(EntityTypeBuilder<Withdrawal> builder)
    {
        builder.ToTable("Withdrawals");
        builder.HasKey(w => w.Id);
        builder.Property(w => w.Amount).HasColumnType("decimal(18,2)");
        builder.Property(w => w.Date).HasColumnType("date");
        builder.Property(w => w.Notes).HasMaxLength(500);
        builder.HasIndex(w => w.MonthlyBillId);
    }
}
