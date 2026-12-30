using FluentValidation;
using Microsoft.EntityFrameworkCore;
using MonthlyFinance.BuildingBlocks.Results;
using MonthlyFinance.Contracts.Dtos;
using MonthlyFinance.Features.Common;
using MonthlyFinance.Features.Persistence;

namespace MonthlyFinance.Features.Investments;

/// <summary>Resumo dos investimentos e saldos iniciais (valores ja investidos antes do app, sem ligacao com conta nem mes).</summary>
public class InvestmentsHandler
{
    private readonly IInvestmentReader _reader;
    private readonly MonthlyFinanceDbContext _db;
    private readonly IValidator<AddOpeningRequest> _validator;

    public InvestmentsHandler(IInvestmentReader reader, MonthlyFinanceDbContext db, IValidator<AddOpeningRequest> validator)
    {
        _reader = reader;
        _db = db;
        _validator = validator;
    }

    public async Task<Result<InvestmentSummaryDto>> Get(Guid userId, CancellationToken ct)
    {
        return Result<InvestmentSummaryDto>.Ok(await _reader.GetAsync(userId, ct));
    }

    public async Task<Result> AddOpening(Guid userId, AddOpeningRequest request, CancellationToken ct)
    {
        var invalid = await _validator.CheckAsync(request, ct);
        if (invalid is not null)
        {
            return invalid;
        }

        _db.Set<InvestmentOpening>().Add(new InvestmentOpening
        {
            Id = SequentialGuid.New(),
            UserId = userId,
            Name = request.Name.Trim(),
            Institution = request.Institution.TrimOrNull(),
            RateText = request.RateText.TrimOrNull(),
            Amount = request.Amount,
            Date = request.Date,
            Notes = request.Notes.TrimOrNull()
        });
        await _db.SaveChangesAsync(ct);
        return Result.Ok();
    }

    public async Task<Result> RemoveOpening(Guid userId, Guid openingId, CancellationToken ct)
    {
        var opening = await _db.Set<InvestmentOpening>().FirstOrDefaultAsync(o => o.Id == openingId && o.UserId == userId, ct);
        if (opening is null)
        {
            return Result.Fail(CommonMessages.NotFound);
        }

        _db.Set<InvestmentOpening>().Remove(opening);
        await _db.SaveChangesAsync(ct);
        return Result.Ok();
    }
}
