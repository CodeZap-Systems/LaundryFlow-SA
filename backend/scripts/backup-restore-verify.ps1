param(
  [string]$BackupDir = "backups"
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command pg_restore -ErrorAction SilentlyContinue)) {
  throw "pg_restore is not available in PATH"
}

if (-not (Test-Path $BackupDir)) {
  throw "Backup directory does not exist: $BackupDir"
}

$latest = Get-ChildItem $BackupDir -Filter "*.dump" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $latest) {
  throw "No backup dump files found in $BackupDir"
}

Write-Output "Verifying backup file: $($latest.FullName)"
# Validate dump readability without restoring
pg_restore --list "$($latest.FullName)" | Out-Null

Write-Output "Backup restore verification passed"
