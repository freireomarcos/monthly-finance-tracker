# Cria os pools e as aplicacoes do Controle Financeiro no IIS (Default Web Site), apontando para publish/Api e publish/Spa.
# Precisa de PowerShell como Administrador. Idempotente: pode ser executado de novo.
#   ./scripts/iis-setup.ps1
param(
    [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path,
    [string]$Site = 'Default Web Site'
)

$ErrorActionPreference = 'Stop'
$appcmd = Join-Path $env:windir 'system32\inetsrv\appcmd.exe'

if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Execute este script em um PowerShell como Administrador.'
}

$apps = @(
    @{ Name = 'MonthlyFinance_Api'; Path = Join-Path $RepoRoot 'publish\Api'; LoadProfile = $true },
    @{ Name = 'MonthlyFinance_Spa'; Path = Join-Path $RepoRoot 'publish\Spa'; LoadProfile = $false }
)

foreach ($app in $apps) {
    $name = $app.Name
    if (-not (Test-Path $app.Path)) { throw "Pasta publicada nao encontrada: $($app.Path)" }

    if (-not (& $appcmd list apppool "/apppool.name:$name")) {
        & $appcmd add apppool "/name:$name" /managedRuntimeVersion: /managedPipelineMode:Integrated | Out-Null
    }
    & $appcmd set apppool "/apppool.name:$name" "/processModel.loadUserProfile:$($app.LoadProfile.ToString().ToLower())" | Out-Null

    if (-not ((& $appcmd list app "/site.name:$Site") -match "APP ""$([regex]::Escape("$Site/$name"))""")) {
        & $appcmd add app "/site.name:$Site" "/path:/$name" "/physicalPath:$($app.Path)" "/applicationPool:$name" | Out-Null
    }
    else {
        & $appcmd set app "/app.name:$Site/$name" "/applicationPool:$name" | Out-Null
        & $appcmd set vdir "/vdir.name:$Site/$name/" "/physicalPath:$($app.Path)" | Out-Null
    }

    icacls $app.Path /grant "IIS AppPool\${name}:(OI)(CI)RX" /T /Q | Out-Null
}

$logs = Join-Path $RepoRoot 'publish\Api\logs'
New-Item -ItemType Directory -Force $logs | Out-Null
icacls $logs /grant 'IIS AppPool\MonthlyFinance_Api:(OI)(CI)M' /T /Q | Out-Null

& $appcmd recycle apppool /apppool.name:MonthlyFinance_Api | Out-Null
& $appcmd recycle apppool /apppool.name:MonthlyFinance_Spa | Out-Null

Write-Host 'Spa: http://localhost/MonthlyFinance_Spa/'
Write-Host 'Api: http://localhost/MonthlyFinance_Api/health/ready'
