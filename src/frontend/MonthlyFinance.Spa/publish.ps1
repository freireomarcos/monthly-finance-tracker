# Compila o SPA e copia para publish/Spa (IIS: /MonthlyFinance_Spa), mantendo o config.json do ambiente.
# Uso (PowerShell, nao Git Bash: o Git Bash converte o argumento --base-href em caminho do Windows):
#   ./publish.ps1
param(
    [string]$BaseHref = '/MonthlyFinance_Spa/',
    [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
    [string]$Target = (Join-Path $RepoRoot 'publish\Spa')
)

$ErrorActionPreference = 'Stop'
$env:NODE_OPTIONS = '--use-system-ca'
Set-Location $PSScriptRoot

npx ng build --base-href $BaseHref
if ($LASTEXITCODE -ne 0) { throw 'Falha no build do SPA.' }

$dist = Join-Path $PSScriptRoot 'dist\MonthlyFinance.Spa\browser'
$html = Get-Content (Join-Path $dist 'index.html') -Raw
if ($html -notmatch [regex]::Escape("<base href=`"$BaseHref`"")) { throw "base href inesperado em index.html (esperado $BaseHref)." }

New-Item -ItemType Directory -Force $Target | Out-Null
$configPath = Join-Path $Target 'config.json'
$config = if (Test-Path $configPath) { Get-Content $configPath -Raw } else { $null }

Get-ChildItem $Target -Force | Remove-Item -Recurse -Force
Copy-Item (Join-Path $dist '*') $Target -Recurse
if ($config) { Set-Content $configPath $config -Encoding utf8 -NoNewline }

Write-Host "SPA publicado em $Target"
