# Publica TUDO no IIS local: testes, migrations, Api e SPA, nessa ordem. Sempre rode este script no deploy.
# Uso (PowerShell, na raiz do repositorio ou de qualquer pasta):
#   ./scripts/publish-all.ps1
#   ./scripts/publish-all.ps1 -SkipTests    # so quando os testes acabaram de passar
param(
    [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path,
    [string]$ApiUrl = 'http://localhost/MonthlyFinance_Api',
    [switch]$SkipTests
)

$ErrorActionPreference = 'Stop'
$env:NODE_OPTIONS = '--use-system-ca'
Set-Location $RepoRoot

$backend = Join-Path $RepoRoot 'src\backend'
$solution = Join-Path $backend 'MonthlyFinance.slnx'
$apiProject = Join-Path $backend 'MonthlyFinance.Api'
$featuresProject = Join-Path $backend 'MonthlyFinance.Features'
$spaFolder = Join-Path $RepoRoot 'src\frontend\MonthlyFinance.Spa'
$apiTarget = Join-Path $RepoRoot 'publish\Api'
$offline = Join-Path $apiTarget 'app_offline.htm'

function Step($text) { Write-Host "`n==> $text" -ForegroundColor Cyan }

function Run($description, [scriptblock]$command) {
    & $command
    if ($LASTEXITCODE -ne 0) { throw "Falha: $description (codigo $LASTEXITCODE)." }
}

if (-not (Test-Path (Join-Path $apiTarget 'appsettings.Production.json'))) {
    throw "publish\Api\appsettings.Production.json nao existe. Crie-o antes (connection string, chave JWT, Google, Bootstrap)."
}

if (-not $SkipTests) {
    Step 'Testes do backend'
    Run 'dotnet test' { dotnet test $solution --nologo -v quiet }

    Step 'Testes do SPA'
    Push-Location $spaFolder
    try { Run 'npm test' { npm test --silent } } finally { Pop-Location }
}

Step 'Api: migrations e publish (app_offline ativo durante a troca)'
Set-Content -Path $offline -Value '<html><body>Atualizando...</body></html>'
Start-Sleep -Seconds 3
try {
    Run 'dotnet ef database update' { dotnet ef database update --project $featuresProject --startup-project $apiProject }
    Run 'dotnet publish' { dotnet publish $apiProject -c Release -o $apiTarget --nologo -v quiet }
} finally {
    Remove-Item $offline -ErrorAction SilentlyContinue
}

Step 'SPA: build e publish (preserva o config.json do ambiente)'
Push-Location $spaFolder
try { & ./publish.ps1 } finally { Pop-Location }

Step 'Conferindo a Api'
$healthy = $false
foreach ($attempt in 1..10) {
    try {
        $response = Invoke-WebRequest -Uri "$ApiUrl/health/live" -UseBasicParsing -TimeoutSec 10
        if ($response.StatusCode -eq 200) { $healthy = $true; break }
    } catch {
        Start-Sleep -Seconds 3
    }
}

if (-not $healthy) { throw "A Api nao respondeu em $ApiUrl/health/live. Verifique o pool MonthlyFinance_Api e os logs em publish\Api\logs." }

Write-Host "`nPublicado: Api e SPA em http://localhost/MonthlyFinance_Spa/" -ForegroundColor Green
