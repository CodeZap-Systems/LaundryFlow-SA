#!/usr/bin/env pwsh
<#
  .SYNOPSIS
  Inject production environment secrets and configuration for LaundryFlow

  .DESCRIPTION
  Securely configures all required environment variables for production deployment.
  Supports both interactive prompts and direct parameter passing.

  .PARAMETER Environment
  Deployment environment: 'production', 'staging', 'test'

  .PARAMETER DatabaseUrl
  Azure PostgreSQL connection string (includes credentials)

  .PARAMETER JwtSecret
  JWT signing secret (32+ characters)

  .PARAMETER PayFastMerchantId
  PayFast merchant identifier

  .PARAMETER PayFastMerchantKey
  PayFast merchant key

  .EXAMPLE
  .\production-env-setup.ps1 -Environment production
  
  .EXAMPLE
  .\production-env-setup.ps1 `
    -Environment production `
    -DatabaseUrl "postgresql://user:pass@host:5432/db?sslmode=require" `
    -JwtSecret "your-32-char-secret-here-minimum" `
    -PayFastMerchantId "12345" `
    -PayFastMerchantKey "abcdef123456"

  .NOTES
  Creates .env.production file and sets process environment variables
#>

param(
  [Parameter(Mandatory=$true)]
  [ValidateSet("production", "staging", "test")]
  [string]$Environment,
  
  [Parameter(Mandatory=$false)]
  [string]$DatabaseUrl,
  
  [Parameter(Mandatory=$false)]
  [string]$JwtSecret,
  
  [Parameter(Mandatory=$false)]
  [string]$PayFastMerchantId,
  
  [Parameter(Mandatory=$false)]
  [string]$PayFastMerchantKey,
  
  [Parameter(Mandatory=$false)]
  [string]$WhatsAppAccessToken,
  
  [Parameter(Mandatory=$false)]
  [string]$SageApiKey,
  
  [Parameter(Mandatory=$false)]
  [switch]$DryRun
)

Write-Host "╔════════════════════════════════════════════════════════════════╗"
Write-Host "║       LaundryFlow Production Environment Setup                ║"
Write-Host "║       Environment: $Environment.PadRight(47) ║"
Write-Host "╚════════════════════════════════════════════════════════════════╝`n"

$projectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$envFile = Join-Path $projectRoot ".env.$Environment"

# Helper function to prompt for secrets
function Get-SecureInput {
  param(
    [string]$Prompt,
    [string]$CurrentValue,
    [boolean]$IsSecret = $false
  )
  
  if (-not [string]::IsNullOrEmpty($CurrentValue)) {
    Write-Host "✓ $Prompt`: [provided via parameter]" -ForegroundColor Green
    return $CurrentValue
  }
  
  if ($IsSecret) {
    $credential = Read-Host -Prompt "Enter $Prompt" -AsSecureString
    return [Runtime.InteropServices.Marshal]::PtrToStringAuto(
      [Runtime.InteropServices.Marshal]::SecureStringToCoTaskMemAlloc($credential)
    )
  } else {
    return Read-Host -Prompt "Enter $Prompt"
  }
}

# Collect secrets
Write-Host "📝 Gathering Environment Configuration...`n" -ForegroundColor Cyan

if ([string]::IsNullOrEmpty($DatabaseUrl)) {
  $DatabaseUrl = Get-SecureInput "Database URL" -IsSecret $true
}

if ([string]::IsNullOrEmpty($JwtSecret)) {
  do {
    $JwtSecret = Get-SecureInput "JWT Secret (32+ chars)" -IsSecret $true
    if ($JwtSecret.Length -lt 32) {
      Write-Host "❌ JWT Secret must be at least 32 characters. Length: $($JwtSecret.Length)" -ForegroundColor Red
      $JwtSecret = ""
    }
  } while ([string]::IsNullOrEmpty($JwtSecret))
}

if ([string]::IsNullOrEmpty($PayFastMerchantId)) {
  $PayFastMerchantId = Get-SecureInput "PayFast Merchant ID"
}

if ([string]::IsNullOrEmpty($PayFastMerchantKey)) {
  $PayFastMerchantKey = Get-SecureInput "PayFast Merchant Key" -IsSecret $true
}

if ([string]::IsNullOrEmpty($WhatsAppAccessToken)) {
  $WhatsAppAccessToken = Get-SecureInput "WhatsApp Access Token" -IsSecret $true
}

if ([string]::IsNullOrEmpty($SageApiKey)) {
  $SageApiKey = Get-SecureInput "Sage API Key" -IsSecret $true
}

# Build environment content
Write-Host "`n🔧 Generating environment configuration...`n" -ForegroundColor Cyan

$envContent = @"
# LaundryFlow Production Environment
# Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
# Environment: $Environment

# ============================================================================
# DATABASE CONFIGURATION
# ============================================================================
DATABASE_URL="$DatabaseUrl"

# ============================================================================
# SERVER CONFIGURATION
# ============================================================================
NODE_ENV=production
PORT=3001
ENFORCE_HTTPS=true

# ============================================================================
# SECURITY
# ============================================================================
JWT_SECRET=$JwtSecret
BCRYPT_ROUNDS=12

# ============================================================================
# PAYMENT GATEWAY - PAYFAST
# ============================================================================
PAYFAST_MERCHANT_ID=$PayFastMerchantId
PAYFAST_MERCHANT_KEY=$PayFastMerchantKey
PAYFAST_MODE=live
PAYFAST_RETURN_URL=https://laundryflow.co.za/api/payments/payfast/return
PAYFAST_NOTIFY_URL=https://laundryflow.co.za/api/payments/payfast/notify
PAYFAST_CANCEL_URL=https://laundryflow.co.za/api/payments/cancel

# ============================================================================
# WHATSAPP INTEGRATION
# ============================================================================
WHATSAPP_BUSINESS_ACCOUNT_ID=1750889252555262
WHATSAPP_PHONE_ID=1100193856500220
WHATSAPP_ACCESS_TOKEN=$WhatsAppAccessToken
WHATSAPP_WEBHOOK_VERIFY_TOKEN=laundryflow_whatsapp_webhook_prod_$(Get-Random -Minimum 10000 -Maximum 99999)

# ============================================================================
# SAGE ACCOUNTING INTEGRATION
# ============================================================================
SAGE_BASE_URL=https://resellers.accounting.sageone.co.za/api/2.0.0/Company/Current
SAGE_API_KEY=$SageApiKey
SAGE_USERNAME=prod@codezap.co.za

# ============================================================================
# APPLICATION
# ============================================================================
FRONTEND_URL=https://laundryflow.co.za
BASE_URL=https://api.laundryflow.co.za
APP_NAME=LaundryFlow SA

# ============================================================================
# MONITORING & LOGGING
# ============================================================================
LOG_LEVEL=info
ENABLE_METRICS=true
ALERT_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL

# ============================================================================
# BACKUP CONFIGURATION
# ============================================================================
BACKUP_ENABLED=true
BACKUP_SCHEDULE=0 2 * * *
BACKUP_RETENTION_DAYS=30
"@

# Display configuration (with secrets masked)
Write-Host "Preview Configuration:" -ForegroundColor Yellow
Write-Host "─────────────────────────────────────────────────────────────────" -ForegroundColor Gray

$previewLines = @(
  "NODE_ENV: production"
  "PORT: 3001"
  "DATABASE: $(if ($DatabaseUrl.Length -gt 50) { $DatabaseUrl.Substring(0, 50) + '...' } else { $DatabaseUrl })"
  "JWT_SECRET: $($JwtSecret.Substring(0,8))...***"
  "PAYFAST_MODE: live"
  "ENFORCE_HTTPS: true"
  "WHATSAPP_TOKEN: $($WhatsAppAccessToken.Substring(0,8))...***"
)

foreach ($line in $previewLines) {
  Write-Host "  $line" -ForegroundColor Cyan
}

Write-Host "─────────────────────────────────────────────────────────────────" -ForegroundColor Gray

if ($DryRun) {
  Write-Host "`n✓ DRY RUN MODE - Configuration not saved" -ForegroundColor Yellow
  Write-Host "`nTo apply configuration, run without -DryRun flag`n"
  exit 0
}

# Confirm before writing
Write-Host "`n⚠️  Review the configuration above carefully." -ForegroundColor Yellow
$confirm = Read-Host "Continue and write to $envFile? (yes/no)"

if ($confirm -ne "yes") {
  Write-Host "✓ Cancelled. Configuration not saved." -ForegroundColor Yellow
  exit 0
}

# Write environment file
try {
  $envContent | Out-File -FilePath $envFile -Encoding UTF8 -Force
  Write-Host "`n✅ Configuration saved to: $envFile" -ForegroundColor Green
} catch {
  Write-Host "`n❌ ERROR: Failed to write environment file: $_" -ForegroundColor Red
  exit 1
}

# Set environment variables in current process
Write-Host "`n🔄 Loading environment variables into current session...`n" -ForegroundColor Cyan

$envContent -split "`n" | Where-Object { $_ -match "^[^#]=.+" } | ForEach-Object {
  $key, $value = $_ -split "=", 2
  if ($value -match '^"(.*)"$') {
    $value = $Matches[1]
  }
  [Environment]::SetEnvironmentVariable($key, $value, "Process")
  Write-Host "  ✓ $key" -ForegroundColor Green
}

Write-Host "`n✅ Environment variables loaded for current session`n" -ForegroundColor Green

Write-Host "📋 Next Steps:" -ForegroundColor Cyan
Write-Host "   1. Review .env.$Environment file for accuracy"
Write-Host "   2. Add ALERT_WEBHOOK_URL if monitoring is needed"
Write-Host "   3. Backup .env.$Environment in secure location"
Write-Host "   4. Deploy backend: npm run build && npm start`n"

Write-Host "🔐 Security Reminders:" -ForegroundColor Yellow
Write-Host "   • Never commit .env.$Environment to version control"
Write-Host "   • Rotate JWT_SECRET immediately after production launch"
Write-Host "   • Monitor payment gateway webhook endpoints"
Write-Host "   • Keep database password in secure vault`n"
