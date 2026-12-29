namespace MonthlyFinance.BuildingBlocks.Results;

public static class ResultFailureExtensions
{
    public static Result AsFailure(this Result result)
    {
        return Result.Fail(result.Errors.ToArray());
    }

    public static Result<T> AsFailure<T>(this Result result)
    {
        return Result<T>.Fail(result.Errors.ToArray());
    }
}
