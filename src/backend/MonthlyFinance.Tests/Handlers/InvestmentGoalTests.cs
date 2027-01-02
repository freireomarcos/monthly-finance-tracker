using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Users;
using MonthlyFinance.Tests.Support;
using Xunit;

namespace MonthlyFinance.Tests.Handlers;

public class InvestmentGoalTests
{
    private static (UsersHandler Handler, FakeUserRepository Users, User User) Build()
    {
        var users = new FakeUserRepository();
        var user = new User { Id = Guid.NewGuid(), Email = "a@example.com", Name = "A", Active = true };
        users.Users.Add(user);
        return (new UsersHandler(users, new SetInvestmentGoalRequestValidator()), users, user);
    }

    [Fact]
    public async Task New_users_start_with_the_default_goal()
    {
        var (handler, _, user) = Build();

        var result = await handler.GetInvestmentGoal(user.Id, CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal(User.DefaultInvestmentGoal, result.Value.MonthlyGoal);
    }

    [Fact]
    public async Task Saves_the_goal_and_accepts_zero()
    {
        var (handler, _, user) = Build();

        var saved = await handler.SetInvestmentGoal(user.Id, new SetInvestmentGoalRequest(3500m), CancellationToken.None);
        var zero = await handler.SetInvestmentGoal(user.Id, new SetInvestmentGoalRequest(0m), CancellationToken.None);

        Assert.True(saved.IsSuccess);
        Assert.True(zero.IsSuccess);
        Assert.Equal(0m, user.MonthlyInvestmentGoal);
    }

    [Fact]
    public async Task Rejects_a_negative_goal_and_unknown_users()
    {
        var (handler, _, user) = Build();

        var negative = await handler.SetInvestmentGoal(user.Id, new SetInvestmentGoalRequest(-1m), CancellationToken.None);
        var unknown = await handler.GetInvestmentGoal(Guid.NewGuid(), CancellationToken.None);

        Assert.True(negative.IsFailure);
        Assert.Equal(User.DefaultInvestmentGoal, user.MonthlyInvestmentGoal);
        Assert.True(unknown.IsFailure);
    }
}
