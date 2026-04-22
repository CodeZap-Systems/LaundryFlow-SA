#!/usr/bin/env pwsh
<#
  .SYNOPSIS
  Permanently add PostgreSQL 18 to Windows PATH environment variable

  .DESCRIPTION
  Sets PostgreSQL bin directory in User Environment variables (persists across restarts)
  
  .EXAMPLE
  .\setup-postgres-path.ps1

  .NOTES
  Requires administrator privileges to modify registry
#>

param(
  [string]$PostgresVersion = "18",
  [string]$InstallPath = "C:\Program Files\PostgreSQL\$PostgresVersion"
)

Write-Host "╔════════════════════════════════════════════════════════════════╗"
Write-Host "║  PostgreSQL Permanent PATH Setup for LaundryFlow Production   ║"
Write-Host "╚════════════════════════════════════════════════════════════════╝`n"

# Check if running as admin
$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Host "⚠️  WARNING: Not running as Administrator" -ForegroundColor Yellow
  Write-Host "   Environment variable changes may not persist globally."
  Write-Host "   Click 'Yes' when prompted for UAC elevation, OR manually:"
  Write-Host "   1. System Properties > Environment Variables"
  Write-Host "   2. Add: $InstallPath\bin`n"
}

# Verify PostgreSQL installation
if (-not (Test-Path "$InstallPath\bin\pg_restore.exe")) {
  Write-Host "❌ ERROR: PostgreSQL 18 not found at $InstallPath" -ForegroundColor Red
  Write-Host "   Attempting to find PostgreSQL installation...`n"
  
  $pgInstalls = @()
  if (Test-Path "C:\Program Files\PostgreSQL") {
    $pgInstalls = Get-ChildItem "C:\Program Files\PostgreSQL" -Directory -ErrorAction SilentlyContinue
  }
  
  if ($pgInstalls) {
    Write-Host "   Found PostgreSQL versions:" -ForegroundColor Cyan
    foreach ($install in $pgInstalls) {
      Write-Host "   - $($install.Name)"
    }
    Write-Host "`n   Usage: .\setup-postgres-path.ps1 -PostgresVersion 16`n"
  }
  exit 1
}

Write-Host "✅ Found PostgreSQL 18 at: $InstallPath`n" -ForegroundColor Green

# Get current PATH
$currentPath = [Environment]::GetEnvironmentVariable("PATH", "User")
$pathArray = $currentPath -split ";"

# Check if already in PATH
if ($pathArray -contains "$InstallPath\bin") {
  Write-Host "✓ PostgreSQL bin is already in User PATH" -ForegroundColor Green
  Write-Host "   Location: $InstallPath\bin`n"
  exit 0
}

# Add to PATH
Write-Host "Adding PostgreSQL 18 bin to User PATH...`n"

$newPath = "$InstallPath\bin;" + $currentPath
[Environment]::SetEnvironmentVariable("PATH", $newPath, "User")

if ($LASTEXITCODE -eq 0) {
  Write-Host "✅ Successfully added to User PATH" -ForegroundColor Green
}

# Verify
$updatedPath = [Environment]::GetEnvironmentVariable("PATH", "User")
if ($updatedPath -like "*$InstallPath\bin*") {
  Write-Host "✓ Verification: PATH now contains PostgreSQL bin directory" -ForegroundColor Green
}

Write-Host "`n📋 Next Steps:" -ForegroundColor Cyan
Write-Host "   1. Restart your terminal/PowerShell for changes to take effect"
Write-Host "   2. Verify: where.exe pg_restore`n"

Write-Host "🎯 Test Command (after restart):" -ForegroundColor Yellow
Write-Host "   pg_restore --version`n"

# Refresh current session PATH for immediate use
$env:PATH = $newPath
Write-Host "✓ Current session PATH updated (restart terminal to persist globally)" -ForegroundColor Green
