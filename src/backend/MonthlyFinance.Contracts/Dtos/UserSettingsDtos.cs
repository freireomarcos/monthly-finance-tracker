namespace MonthlyFinance.Contracts.Dtos;

public sealed record InvestmentGoalDto(decimal MonthlyGoal);

public sealed record SetInvestmentGoalRequest(decimal MonthlyGoal);
