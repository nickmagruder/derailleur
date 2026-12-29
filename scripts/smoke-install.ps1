#Requires -Version 5.1
<#
.SYNOPSIS
  Installs the registry from a pushed ref into a fresh app and builds it.
.EXAMPLE
  powershell -File scripts\smoke-install.ps1 -Ref v0.1.0 -Template vite
.EXAMPLE
  powershell -File scripts\smoke-install.ps1 -Ref v0.1.0 -Template next -ExistingTokens
#>
param(
  [Parameter(Mandatory)][string]$Ref,
  [Parameter(Mandatory)][ValidateSet('next', 'vite')][string]$Template,
  # Adds button before theme, into an app that already has its own tokens.
  [switch]$ExistingTokens,
  [string]$WorkDir = (Join-Path ([IO.Path]::GetTempPath()) "derailleur-smoke-$Template-$(Get-Random)")
)

$ErrorActionPreference = 'Stop'
$shadcn = 'shadcn@4.24.1'
$repo = 'nickmagruder/derailleur'

function Invoke-Step([string]$What, [string]$Command, [string[]]$Arguments) {
  Write-Host "== $What"
  & $Command @Arguments
  if ($LASTEXITCODE -ne 0) { throw "$What failed with exit code $LASTEXITCODE" }
}

function Add-Item([string[]]$Names) {
  $addresses = $Names | ForEach-Object { "$repo/$_#$Ref" }
  Invoke-Step "add $($Names -join ', ')" 'npx' (@('--yes', $shadcn, 'add') + $addresses + @('--yes', '--overwrite'))
}

New-Item -ItemType Directory -Force $WorkDir | Out-Null
Push-Location $WorkDir
try {
  Invoke-Step 'init' 'npx' @('--yes', $shadcn, 'init', '--template', $Template, '--base', 'radix',
    '--preset', 'nova', '--name', 'app', '--no-monorepo', '--yes')
  Set-Location (Join-Path $WorkDir 'app')

  $root = Join-Path $PSScriptRoot '..'
  $registry = Get-Content (Join-Path $root 'registry.json') -Raw | ConvertFrom-Json
  $names = @($registry.items | ForEach-Object { $_.name })

  if ($ExistingTokens) {
    Add-Item @('button')
    Add-Item @('theme')
  }
  else {
    Add-Item @('theme')
    Add-Item @($names | Where-Object { $_ -ne 'theme' })
  }

  $src = if (Test-Path 'src') { 'src' } else { '.' }
  $page = if ($Template -eq 'next') { 'app/page.tsx' } else { "$src/App.tsx" }
  if ($Template -eq 'next' -and -not (Test-Path $page)) { $page = 'src/app/page.tsx' }
  $source = if ($ExistingTokens) { 'smoke-button.tsx' } else { 'smoke-page.tsx' }
  $content = Get-Content (Join-Path $PSScriptRoot $source) -Raw
  if ($Template -eq 'next') { $content = "`"use client`";`n`n$content" }
  [IO.File]::WriteAllText((Join-Path (Get-Location) $page), $content)

  Invoke-Step 'build' 'npm' @('run', 'build')

  $built = if ($Template -eq 'next') { '.next' } else { 'dist' }
  $css = (Get-ChildItem $built -Recurse -Filter *.css | ForEach-Object { Get-Content $_.FullName -Raw }) -join "`n"
  $expected = @('--primary', '--background', 'min-h-11')
  if (-not $ExistingTokens) { $expected += @('IBM Plex Sans', 'IBM Plex Mono', '--level-1', '.duration-fast') }
  $missing = @($expected | Where-Object { $css -notmatch [regex]::Escape($_) })
  if ($missing.Count) { throw "Missing from the built CSS: $($missing -join ', ')" }
  if ($css -match '(^|[}\s,])html[^{}]*\{[^{}]*font-family:\s*var\(--font-mono') {
    throw 'The built CSS sets <html> in the mono font'
  }

  Write-Host "PASS: $Template from #$Ref in $(Get-Location)"
}
finally {
  Pop-Location
}
