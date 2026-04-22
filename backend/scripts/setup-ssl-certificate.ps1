#!/usr/bin/env pwsh
<#
  .SYNOPSIS
  Setup SSL/TLS certificate for LaundryFlow production

  .DESCRIPTION
  Supports multiple certificate sources:
  - Self-signed certificate (development/testing)
  - Let's Encrypt via Certbot (automated renewal)
  - Azure Key Vault integration
  - Existing certificate import

  .PARAMETER CertificateType
  Type of certificate: 'self-signed', 'letsencrypt', 'keyvault', 'import'

  .PARAMETER Domain
  Domain name for certificate (e.g., api.laundryflow.co.za)

  .PARAMETER CertificatePath
  Path to existing certificate file

  .PARAMETER KeyPath
  Path to existing key file

  .EXAMPLE
  .\setup-ssl-certificate.ps1 -CertificateType self-signed -Domain localhost
  
  .EXAMPLE
  .\setup-ssl-certificate.ps1 -CertificateType import -CertificatePath C:\certs\api.crt -KeyPath C:\certs\api.key

  .NOTES
  Stores certificates in ./certs/ directory
#>

param(
  [Parameter(Mandatory=$true)]
  [ValidateSet("self-signed", "letsencrypt", "keyvault", "import")]
  [string]$CertificateType,
  
  [Parameter(Mandatory=$false)]
  [string]$Domain = "localhost",
  
  [Parameter(Mandatory=$false)]
  [string]$CertificatePath,
  
  [Parameter(Mandatory=$false)]
  [string]$KeyPath,
  
  [Parameter(Mandatory=$false)]
  [int]$ValidityDays = 365
)

Write-Host "╔════════════════════════════════════════════════════════════════╗"
Write-Host "║          LaundryFlow SSL/TLS Certificate Setup               ║"
Write-Host "║          Certificate Type: $CertificateType.PadRight(43) ║"
Write-Host "╚════════════════════════════════════════════════════════════════╝`n"

$projectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$certsDir = Join-Path $projectRoot "certs"

# Create certs directory if it doesn't exist
if (-not (Test-Path $certsDir)) {
  New-Item -ItemType Directory -Path $certsDir -Force | Out-Null
  Write-Host "✓ Created certs directory: $certsDir`n" -ForegroundColor Green
}

switch ($CertificateType) {
  "self-signed" {
    Write-Host "🔒 Creating Self-Signed Certificate for $Domain`n" -ForegroundColor Cyan
    
    # Check if OpenSSL is available
    $openssl = Get-Command openssl -ErrorAction SilentlyContinue
    if (-not $openssl) {
      Write-Host "❌ ERROR: OpenSSL not found. Install it via:" -ForegroundColor Red
      Write-Host "   - Windows Subsystem for Linux (WSL2)"
      Write-Host "   - Git Bash"
      Write-Host "   - chocolatey: choco install openssl`n"
      exit 1
    }

    $certFile = Join-Path $certsDir "server.crt"
    $keyFile = Join-Path $certsDir "server.key"
    $configFile = Join-Path $certsDir "openssl.conf"

    # Create OpenSSL config
    $opensslConfig = @"
[req]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
req_extensions = v3_req

[dn]
C=ZA
ST=Gauteng
L=Johannesburg
O=LaundryFlow
OU=IT Department
emailAddress=admin@laundryflow.co.za
CN=$Domain

[v3_req]
subjectAltName = DNS:$Domain,DNS:*.laundryflow.local
keyUsage = keyEncipherment, dataEncipherment
extendedKeyUsage = serverAuth
"@

    $opensslConfig | Out-File -FilePath $configFile -Encoding UTF8 -Force

    try {
      openssl req -new -x509 -days $ValidityDays -nodes `
        -out $certFile `
        -keyout $keyFile `
        -config $configFile

      if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Self-signed certificate created" -ForegroundColor Green
        Write-Host "   Certificate: $certFile" -ForegroundColor Cyan
        Write-Host "   Key: $keyFile`n" -ForegroundColor Cyan
      }
    } catch {
      Write-Host "❌ ERROR: Failed to create certificate: $_" -ForegroundColor Red
      exit 1
    }
  }

  "letsencrypt" {
    Write-Host "🔐 Let's Encrypt Certificate Setup via Certbot`n" -ForegroundColor Cyan
    
    # Check if certbot is available
    $certbot = Get-Command certbot -ErrorAction SilentlyContinue
    if (-not $certbot) {
      Write-Host "❌ ERROR: Certbot not found. Install via:" -ForegroundColor Red
      Write-Host "   1. Windows: https://certbot.eff.org/instructions?os=windows"
      Write-Host "   2. WSL: sudo apt-get install certbot python3-certbot-standalone`n"
      exit 1
    }

    Write-Host "⚠️  Manual Steps Required:" -ForegroundColor Yellow
    Write-Host "   1. Ensure domain $Domain points to this server"
    Write-Host "   2. Ensure ports 80/443 are accessible from internet"
    Write-Host "   3. Run: certbot certonly --standalone -d $Domain`n"
    
    Write-Host "After certificate is obtained, run:" -ForegroundColor Cyan
    Write-Host "   Copy from: /etc/letsencrypt/live/$Domain/$('{fullchain,privkey}.pem')"
    Write-Host "   To: $certsDir`n"
  }

  "keyvault" {
    Write-Host "🔑 Azure Key Vault Certificate Import`n" -ForegroundColor Cyan
    
    $keyVaultName = Read-Host "Enter Azure Key Vault name"
    $certificateName = Read-Host "Enter Certificate name in Key Vault"

    Write-Host "`n🔄 Requires Azure CLI..." -ForegroundColor Cyan
    Write-Host "   1. Install Azure CLI: https://docs.microsoft.com/cli/azure/install-azure-cli"
    Write-Host "   2. Login: az login"
    Write-Host "   3. Download certificate:`n"
    Write-Host "   az keyvault certificate download " +
      "-n $certificateName -f $certsDir\server.pfx " +
      "--vault-name $keyVaultName`n"
    
    Write-Host "   4. Extract PEM from PFXF:" -ForegroundColor Cyan
    Write-Host "   openssl pkcs12 -in $certsDir\server.pfx -out $certsDir\server.pem -nodes`n"
  }

  "import" {
    Write-Host "📂 Importing Existing Certificate`n" -ForegroundColor Cyan
    
    if (-not $CertificatePath -or -not $KeyPath) {
      Write-Host "❌ ERROR: -CertificatePath and -KeyPath are required" -ForegroundColor Red
      exit 1
    }

    if (-not (Test-Path $CertificatePath)) {
      Write-Host "❌ ERROR: Certificate file not found: $CertificatePath" -ForegroundColor Red
      exit 1
    }

    if (-not (Test-Path $KeyPath)) {
      Write-Host "❌ ERROR: Key file not found: $KeyPath" -ForegroundColor Red
      exit 1
    }

    $destCert = Join-Path $certsDir "server.crt"
    $destKey = Join-Path $certsDir "server.key"

    Copy-Item -Path $CertificatePath -Destination $destCert -Force
    Copy-Item -Path $KeyPath -Destination $destKey -Force

    Write-Host "✅ Certificate imported successfully" -ForegroundColor Green
    Write-Host "   Certificate: $destCert" -ForegroundColor Cyan
    Write-Host "   Key: $destKey`n" -ForegroundColor Cyan
  }
}

# Display server configuration
Write-Host "📋 Express Server Configuration:" -ForegroundColor Yellow
Write-Host @"
// In your server.ts or server.js:
import fs from 'fs';
import https from 'https';

const cert = fs.readFileSync('./certs/server.crt');
const key = fs.readFileSync('./certs/server.key');

const httpsServer = https.createServer({ key, cert }, app);
httpsServer.listen(443, () => {
  console.log('🔒 HTTPS Server running on port 443');
});
"@ -ForegroundColor Cyan

Write-Host "`n📋 Environment Variables:" -ForegroundColor Yellow
Write-Host "ENFORCE_HTTPS=true" -ForegroundColor Cyan
Write-Host "SSL_CERT_PATH=./certs/server.crt" -ForegroundColor Cyan
Write-Host "SSL_KEY_PATH=./certs/server.key`n" -ForegroundColor Cyan

Write-Host "🔐 Security Checklist:" -ForegroundColor Yellow
Write-Host "   ☐ Certificate files stored in secure location"
Write-Host "   ☐ Private key permissions restricted (chmod 600)"
Write-Host "   ☐ Certificate renewal scheduled (Let's Encrypt)"
Write-Host "   ☐ ENFORCE_HTTPS enabled in production"
Write-Host "   ☐ HSTS headers configured (server.ts)`n"

Write-Host "✅ Certificate setup complete!`n" -ForegroundColor Green
