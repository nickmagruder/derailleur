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

# -Overwrite replaces files the new app already has. The theme is added without it, as the README does.
function Add-Item([string[]]$Names, [switch]$Overwrite) {
  $addresses = $Names | ForEach-Object { "$repo/$_#$Ref" }
  $flags = if ($Overwrite) { @('--yes', '--overwrite') } else { @('--yes') }
  Invoke-Step "add $($Names -join ', ')" 'npx' (@('--yes', $shadcn, 'add') + $addresses + $flags)
}

# The light-mode --primary in the app's own stylesheet.
function Get-Primary {
  $file = (Get-Content 'components.json' -Raw | ConvertFrom-Json).tailwind.css
  $match = [regex]::Match((Get-Content $file -Raw), '(?m)^\s*--primary:\s*([^;]+);')
  if (-not $match.Success) { throw "No --primary in $file" }
  $match.Groups[1].Value.Trim()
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
  # -Ref picks the items named here; their dependencies install from the ref registry.json pins.
  $pins = @($registry.items.registryDependencies | Where-Object { $_ -like "$repo/*" } |
      ForEach-Object { ($_ -split '#', 2)[1] } | Sort-Object -Unique)
  if ($pins.Count -ne 1 -or $pins[0] -cne $Ref) {
    throw "registry.json pins dependencies to '$($pins -join ', ')', not '$Ref'. Run scripts/set-registry-ref.mjs $Ref, then push."
  }

  $teal = '#0a6b63'
  if ($ExistingTokens) {
    $own = Get-Primary
    Add-Item @('button') -Overwrite
    $afterButton = Get-Primary
    if ($afterButton -ne $own) {
      throw "add button changed --primary from $own to $afterButton; the README says an app can keep its own tokens"
    }
    Add-Item @('theme')
  }
  else {
    Add-Item @('theme')
  }
  if ((Get-Primary) -ne $teal) { throw "add theme left --primary at $(Get-Primary), not $teal" }
  if (-not $ExistingTokens) { Add-Item @($names | Where-Object { $_ -ne 'theme' }) -Overwrite }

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
  if (-not $ExistingTokens) { $expected += @('--level-1', '.duration-fast') }
  $missing = @($expected | Where-Object { $css -notmatch [regex]::Escape($_) })
  if ($missing.Count) { throw "Missing from the built CSS: $($missing -join ', ')" }
  if (-not $ExistingTokens) {
    # An @font-face rule alone names a family, so look for the token that applies it.
    # Vite inlines the theme's font tokens, so each build names the applied family in its own place.
    $applied = @{
      'IBM Plex Sans' = '(--font-sans|--default-font-family):'
      'IBM Plex Mono' = '(--font-mono:|--default-mono-font-family:|\.font-mono\{font-family:)'
    }
    foreach ($font in $applied.GetEnumerator()) {
      if ($css -notmatch "$($font.Value)\s*[`"']?$($font.Key)") { throw "The built CSS does not apply $($font.Key)" }
    }
  }
  if ($css -notmatch "--primary:\s*$teal") { throw "The built CSS does not set --primary to $teal" }
  if ($css -match '(^|[{}\s,])html[^{}]*\{[^{}]*font-family:\s*(var\(--font-mono|["'']?IBM Plex Mono)') {
    throw 'The built CSS sets <html> in the mono font'
  }

  Write-Host "PASS: $Template from #$Ref in $(Get-Location)"
}
finally {
  Pop-Location
}
