using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using MonthlyFinance.Features.Catalog;
using MonthlyFinance.Features.Incomes;
using MonthlyFinance.Features.MonthlyBills;
using MonthlyFinance.Features.UserBills;

namespace MonthlyFinance.Tests.Support;

internal static class TestHandlers
{
    public static MonthlyBillsHandler MonthlyBills(FakeStore store, TimeProvider? time = null)
    {
        var bills = new FakeMonthlyBillRepository(store);
        return new MonthlyBillsHandler(
            bills,
            Mock.Of<IMonthReader>(),
            new FakeUserBillRepository(store),
            new FakeIncomeRepository(store),
            new FakeCatalogReadPort(),
            new MonthGuard(bills),
            time ?? TimeProvider.System,
            NullLogger<MonthlyBillsHandler>.Instance,
            new AddMonthlyBillRequestValidator(),
            new AddOneOffBillRequestValidator(),
            new UpdateMonthlyBillRequestValidator(),
            new RegisterPaymentRequestValidator(),
            new RegisterWithdrawalRequestValidator());
    }

    public static IncomesHandler Incomes(FakeStore store)
    {
        return new IncomesHandler(new FakeIncomeRepository(store), new MonthGuard(new FakeMonthlyBillRepository(store)), new IncomeRequestValidator());
    }

    public static UserBillsHandler UserBills(FakeStore store, ICatalogReadPort? catalog = null)
    {
        return new UserBillsHandler(new FakeUserBillRepository(store), new FakeMonthlyBillRepository(store), catalog ?? new FakeCatalogReadPort(), new UserBillRequestValidator());
    }
}
