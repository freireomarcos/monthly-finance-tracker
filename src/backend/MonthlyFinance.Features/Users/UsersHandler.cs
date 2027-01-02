using FluentValidation;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;

namespace MonthlyFinance.Features.Users;

public class UsersHandler
{
    private readonly IUserRepository _users;
    private readonly IValidator<SetInvestmentGoalRequest> _goalValidator;

    public UsersHandler(IUserRepository users, IValidator<SetInvestmentGoalRequest> goalValidator)
    {
        _users = users;
        _goalValidator = goalValidator;
    }

    public async Task<Result<AuthUserDto>> GetCurrent(Guid userId, CancellationToken ct)
    {
        var user = await _users.GetByIdAsync(userId, ct);
        if (user is null || !user.Active)
        {
            return Result<AuthUserDto>.Fail(CommonMessages.NotFound);
        }

        return Result<AuthUserDto>.Ok(UserMapper.ToDto(user));
    }

    public async Task<Result<InvestmentGoalDto>> GetInvestmentGoal(Guid userId, CancellationToken ct)
    {
        var user = await _users.GetByIdAsync(userId, ct);
        if (user is null || !user.Active)
        {
            return Result<InvestmentGoalDto>.Fail(CommonMessages.NotFound);
        }

        return Result<InvestmentGoalDto>.Ok(new InvestmentGoalDto(user.MonthlyInvestmentGoal));
    }

    public async Task<Result<InvestmentGoalDto>> SetInvestmentGoal(Guid userId, SetInvestmentGoalRequest request, CancellationToken ct)
    {
        var validation = await _goalValidator.ValidateAsync(request, ct);
        if (!validation.IsValid)
        {
            return validation.ToErrorResult<InvestmentGoalDto>();
        }

        var user = await _users.GetByIdAsync(userId, ct);
        if (user is null || !user.Active)
        {
            return Result<InvestmentGoalDto>.Fail(CommonMessages.NotFound);
        }

        user.MonthlyInvestmentGoal = request.MonthlyGoal;
        await _users.SaveAsync(ct);
        return Result<InvestmentGoalDto>.Ok(new InvestmentGoalDto(user.MonthlyInvestmentGoal));
    }
}
