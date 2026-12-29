using MonthlyFinance.Api.Security;
using MonthlyFinance.Contracts.Rules;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api.Controllers;

[ApiController]
[Authorize(Roles = AppRoles.User)]
public abstract class ApiControllerBase : ControllerBase
{
    protected Guid CurrentUserId => User.RequiredUserId();

    protected bool TryParseCompetence(string text, out DateOnly competence)
    {
        return CompetenceRules.TryParse(text, out competence);
    }

    protected ActionResult InvalidCompetence()
    {
        return BadRequest(new { errors = new[] { CompetenceRules.InvalidMessage } });
    }
}
