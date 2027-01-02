using MonthlyFinance.Contracts.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace MonthlyFinance.Features.Users;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("Users");
        builder.HasKey(u => u.Id);
        builder.Property(u => u.Email).HasMaxLength(256).IsRequired();
        builder.Property(u => u.Name).HasMaxLength(200).IsRequired();
        builder.Property(u => u.MonthlyInvestmentGoal).HasPrecision(18, 2);
        builder.HasIndex(u => u.Email).IsUnique();
        builder.HasMany(u => u.Roles).WithOne().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class UserRoleConfiguration : IEntityTypeConfiguration<UserRole>
{
    public void Configure(EntityTypeBuilder<UserRole> builder)
    {
        builder.ToTable("UserRoles");
        builder.HasKey(r => new { r.UserId, r.Role });
        builder.Property(r => r.Role).HasConversion<int>();
        builder.HasOne<RoleLookup>().WithMany().HasForeignKey(r => r.Role).OnDelete(DeleteBehavior.Restrict);
    }
}

public class RoleLookupConfiguration : IEntityTypeConfiguration<RoleLookup>
{
    public void Configure(EntityTypeBuilder<RoleLookup> builder)
    {
        builder.ToTable("Roles");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).HasConversion<int>().ValueGeneratedNever();
        builder.Property(r => r.Name).HasMaxLength(50).IsRequired();
        builder.HasData(
            new RoleLookup { Id = UserRoleType.User, Name = nameof(UserRoleType.User) },
            new RoleLookup { Id = UserRoleType.Administrator, Name = nameof(UserRoleType.Administrator) });
    }
}
