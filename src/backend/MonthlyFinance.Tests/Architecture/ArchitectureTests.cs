using System.Reflection;
using MonthlyFinance.Api.Controllers;
using MonthlyFinance.Contracts.Dtos;
using Microsoft.AspNetCore.Authorization;

namespace MonthlyFinance.Tests.Architecture;

public class ArchitectureTests
{
    private static readonly Type[] Controllers = typeof(ApiControllerBase).Assembly.GetTypes()
        .Where(t => typeof(ApiControllerBase).IsAssignableFrom(t) && !t.IsAbstract)
        .ToArray();

    [Fact]
    public void Only_auth_actions_are_anonymous()
    {
        var anonymous = Controllers
            .SelectMany(c => c.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly))
            .Where(m => m.GetCustomAttribute<AllowAnonymousAttribute>() is not null || m.DeclaringType!.GetCustomAttribute<AllowAnonymousAttribute>() is not null)
            .Select(m => $"{m.DeclaringType!.Name}.{m.Name}")
            .OrderBy(n => n)
            .ToArray();

        Assert.Equal(new[] { "AuthController.Logout", "AuthController.Refresh", "AuthController.SignInWithGoogle" }, anonymous);
    }

    [Fact]
    public void Admin_controllers_require_the_administrator_role()
    {
        var admin = Controllers.Where(c => c.Name.StartsWith("Admin")).ToArray();

        Assert.NotEmpty(admin);
        Assert.All(admin, controller =>
        {
            var roles = controller.GetCustomAttributes<AuthorizeAttribute>().Select(a => a.Roles);
            Assert.Contains(MonthlyFinance.Contracts.Rules.AppRoles.Administrator, roles);
        });
    }

    [Fact]
    public void Every_controller_requires_at_least_the_user_role()
    {
        var roles = typeof(ApiControllerBase).GetCustomAttributes<AuthorizeAttribute>().Select(a => a.Roles);

        Assert.Contains(MonthlyFinance.Contracts.Rules.AppRoles.User, roles);
    }

    [Fact]
    public void No_action_receives_the_user_id_from_the_client()
    {
        var offenders = Controllers
            .SelectMany(c => c.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly))
            .SelectMany(m => m.GetParameters().Select(p => (m, p)))
            .Where(x => x.p.Name!.Equals("userId", StringComparison.OrdinalIgnoreCase))
            .Select(x => $"{x.m.DeclaringType!.Name}.{x.m.Name}")
            .ToArray();

        Assert.Empty(offenders);
    }

    [Fact]
    public void No_contract_carries_a_user_id()
    {
        var offenders = typeof(UserBillRequest).Assembly.GetTypes()
            .Where(t => t.Namespace == typeof(UserBillRequest).Namespace)
            .SelectMany(t => t.GetProperties().Select(p => (t, p)))
            .Where(x => x.p.Name.Equals("UserId", StringComparison.OrdinalIgnoreCase))
            .Select(x => x.t.Name)
            .ToArray();

        Assert.Empty(offenders);
    }

    [Fact]
    public void Payment_amount_is_never_persisted_as_a_total()
    {
        var persisted = typeof(MonthlyFinance.Features.MonthlyBills.MonthlyBill).GetProperties().Select(p => p.Name);

        Assert.DoesNotContain("PaidAmount", persisted);
        Assert.DoesNotContain("Status", persisted);
    }
}
