using FluentValidation;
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

    /// <summary>Valida e devolve a falha pronta, ou nulo quando a requisicao e valida.</summary>
    public static async Task<Result?> CheckAsync<T>(this IValidator<T> validator, T request, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(request, ct);
        return validation.IsValid ? null : validation.ToErrorResult();
    }
}
