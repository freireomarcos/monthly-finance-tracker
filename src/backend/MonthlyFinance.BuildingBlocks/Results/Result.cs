namespace MonthlyFinance.BuildingBlocks.Results;

public class Result
{
    public bool IsSuccess { get; }
    public bool IsFailure => !IsSuccess;
    public IReadOnlyList<Error> Errors { get; }

    protected Result(bool isSuccess, IReadOnlyList<Error> errors)
    {
        IsSuccess = isSuccess;
        Errors = errors;
    }

    public static Result Ok()
    {
        return new Result(true, Array.Empty<Error>());
    }

    public static Result Fail(params Error[] errors)
    {
        return new Result(false, errors);
    }

    public static Result Fail(string message, string code = "erro")
    {
        return Fail(new Error(code, message));
    }
}

public class Result<T> : Result
{
    public T Value { get; }

    private Result(bool isSuccess, T value, IReadOnlyList<Error> errors) : base(isSuccess, errors)
    {
        Value = value;
    }

    public static Result<T> Ok(T value)
    {
        return new Result<T>(true, value, Array.Empty<Error>());
    }

    public static new Result<T> Fail(params Error[] errors)
    {
        return new Result<T>(false, default!, errors);
    }

    public static new Result<T> Fail(string message, string code = "erro")
    {
        return Fail(new Error(code, message));
    }
}
