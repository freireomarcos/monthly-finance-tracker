# Monthly Finance

A web app to control personal finances month by month: pick suggested bills or register your own, plan the amount of each one, mark them as paid, track incomes and review the history. It replaces a spreadsheet.

The interface is in Brazilian Portuguese and the currency is BRL.

## Features

- Suggested bills (templates) or your own bills, never deleted, only deactivated.
- Monthly control: planned amount, payments (any date, any method), incomes and status per bill.
- Totals and balance calculated in one place, always derived from payments, never stored.
- Comparison of each bill with the previous month and its weight in the month's planned income.
- Only the latest month is editable, previous months are read-only (also in the API).
- Opening a new month clones the previous one (active bills, planned amounts and unreceived incomes).
- History, charts and a category report.
- Month board with drag and drop: drop a bill on Paid or Partial to open its payment drawer.
- Investments: contributions are bills in an investment category (paying is the contribution), withdrawals are recorded on the month, and the total invested, by institution, rate of income invested and cumulative total show up in a dedicated page, charts and history. No yield or CDI calculation.
- Monthly PDF summary ("Exportar PDF" on the month screen): header, income, bills, investments and balance KPIs, where the income goes, bills by category and a detail page. Generated on the server with PDFsharp/MigraDoc.
- Admin area to manage categories, payment methods and bill templates.
- Roles `User` and `Administrator`.

## Stack

- .NET 11, ASP.NET Core Web API
- Angular 22 single-page app (standalone, zoneless, signals, PrimeNG, ECharts)
- SQL Server, EF Core for writes and migrations, Dapper for reads
- Hexagonal architecture with a result pattern, no mediator
- FluentValidation in the handlers
- Google sign-in, short-lived ES256 JWT with a session cookie
- xUnit and Moq for the backend, Vitest for the frontend

## Solution layout

```
src/
  backend/
    MonthlyFinance.slnx
    MonthlyFinance.BuildingBlocks/   Result pattern
    MonthlyFinance.Contracts/        DTOs and pure rules
    MonthlyFinance.Features/         Slices: handlers, validators, EF Core, Dapper
    MonthlyFinance.Integrations/     Adapters (Google sign-in)
    MonthlyFinance.Api/              Web API
    MonthlyFinance.Tests/            Unit tests with in-memory fakes
  frontend/
    MonthlyFinance.Spa/              Angular app, talks to the API over HTTP
docs/
scripts/                             IIS setup
```

Dependencies flow `BuildingBlocks` <- `Contracts` <- `Features` <- `Integrations` <- `Api`. The Angular app only knows the API over HTTP.

## Getting started

Requirements: .NET 11 SDK, a recent Node.js LTS and a SQL Server instance (LocalDB or Express).

1. Set the connection string in `src/backend/MonthlyFinance.Api/appsettings.json` (or user secrets) and apply the migrations:

   ```
   dotnet ef database update --project src/backend/MonthlyFinance.Features --startup-project src/backend/MonthlyFinance.Api
   ```

2. Generate an ES256 private key in PEM and set it in the API user secrets as `Auth:TokenPrivateKeyPem`, together with `Auth:GoogleClientId` and `Bootstrap:AdminEmail` (the first administrator). Leaving `Auth:AllowedEmails` empty accepts any verified Google account, so restrict it on a public deployment. Never commit these values.

3. In Google Cloud, create an OAuth client of type Web application and add the app origin (for example `http://localhost:4200`) to the authorized JavaScript origins.

4. Copy `src/frontend/MonthlyFinance.Spa/public/config.example.json` to `config.json` in the same folder and fill `googleClientId` and `apiBaseUrl`. PrimeNG 22 uses the PrimeUI License: request a free Community key at https://primeui.dev (individuals and non-commercial open source qualify, yearly renewal) and set it as `primeLicense`. Without it the app works but shows a red license notice.

5. Run both projects:

   ```
   dotnet run --project src/backend/MonthlyFinance.Api
   cd src/frontend/MonthlyFinance.Spa && npm ci && npm start
   ```

   The API listens on `http://localhost:5250` and the app on `http://localhost:4200`.

## Tests

```
dotnet build src/backend/MonthlyFinance.slnx
dotnet test src/backend/MonthlyFinance.slnx
```

The Angular tests run with `npm test` inside `src/frontend/MonthlyFinance.Spa`. The .NET tests are unit tests only and use fakes (no database).

## Publishing (IIS)

`scripts/iis-setup.ps1` creates the application pools and apps once (PowerShell as Administrator). After that, every deploy is a single command, which publishes backend and frontend together:

```
./scripts/publish-all.ps1
```

It runs the tests, applies the migrations, publishes the API (using `app_offline.htm` during the swap), builds and publishes the SPA keeping its `config.json`, and checks the API health endpoint. It needs `publish/Api/appsettings.Production.json` (not versioned).

## Notes

- Every model change is a new migration. Seeds (categories, payment methods, templates) live in `Catalog/CatalogSeed.cs`.
- `UserId` comes only from the token. A resource that belongs to another user is answered as not found.
- A role change only takes effect after the token is renewed (up to 15 minutes) or after signing in again.
- Cards and operation types exist in the database and API, but are not in the menu yet.

## License

MIT, see `LICENSE`.
