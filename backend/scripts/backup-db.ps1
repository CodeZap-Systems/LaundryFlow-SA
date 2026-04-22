param(
  [string]$BackupDir = "backups",
  [int]$RetentionDays = 30
)

$ErrorActionPreference = "Stop"

if (-not $env:DATABASE_URL) {
  throw "DATABASE_URL is not set"
}

if (-not (Get-Command pg_dump -ErrorAction SilentlyContinue)) {
  throw "pg_dump is not available in PATH"
}

if (-not (Test-Path $BackupDir)) {
  New-Item -ItemType Directory -Path $BackupDir | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$filename = "laundryflow-backup-$timestamp.dump"
$filepath = Join-Path $BackupDir $filename

Write-Output "Creating backup: $filepath"
pg_dump --format=custom --file="$filepath" "$env:DATABASE_URL"

Write-Output "Pruning backups older than $RetentionDays days"
Get-ChildItem $BackupDir -Filter "*.dump" |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays) } |
  Remove-Item -Force

Write-Output "Backup completed successfully"
