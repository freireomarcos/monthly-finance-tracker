using FluentValidation.Results;
using MonthlyFinance.BuildingBlocks.Results;

namespace MonthlyFinance.Features.Common;

public static class ValidationExtensions
{
    public static Result ToErrorResult(this ValidationResult validation)
    {
        return Result.Fail(validation.Errors.Select(e => new Error("validation", e.ErrorMessage)).ToArray());
    }

    public static Result<T> ToErrorResult<T>(this ValidationResult validation)
    {
        return Result<T>.Fail(validation.Errors.Select(e => new Error("validation", e.ErrorMessage)).ToArray());
    }
}
