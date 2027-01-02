using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Users;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[Route("api/users/me")]
public class UsersController : ApiControllerBase
{
    private readonly UsersHandler _users;

    public UsersController(UsersHandler users)
    {
        _users = users;
    }

    [HttpGet("investment-goal")]
    public async Task<ActionResult<InvestmentGoalDto>> GetInvestmentGoal(CancellationToken ct)
    {
        return (await _users.GetInvestmentGoal(CurrentUserId, ct)).ToActionResult();
    }

    [HttpPut("investment-goal")]
    public async Task<ActionResult<InvestmentGoalDto>> SetInvestmentGoal(SetInvestmentGoalRequest request, CancellationToken ct)
    {
        return (await _users.SetInvestmentGoal(CurrentUserId, request, ct)).ToActionResult();
    }
}
