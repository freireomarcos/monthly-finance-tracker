using MonthlyFinance.BuildingBlocks.Results;
using Microsoft.AspNetCore.Mvc;

namespace MonthlyFinance.Api;

public static class ResultExtensions
{
    public static ActionResult ToActionResult(this Result result)
    {
        if (result.IsSuccess)
        {
            return new NoContentResult();
        }

        return FailureResponse(result);
    }

    public static ActionResult<T> ToActionResult<T>(this Result<T> result)
    {
        if (result.IsSuccess)
        {
            return new OkObjectResult(result.Value);
        }

        return FailureResponse(result);
    }

    private static ActionResult FailureResponse(Result result)
    {
        var body = new { errors = result.Errors.Select(e => e.Message) };
        return new BadRequestObjectResult(body);
    }
}
