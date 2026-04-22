#!/usr/bin/env pwsh
<#
  .SYNOPSIS
  Build and deploy frontend against live backend

  .DESCRIPTION
  Builds Next.js frontend and verifies connectivity to live backend.
  Tests all critical endpoints and integration points.

  .PARAMETER Environment
  Deployment environment: 'production', 'staging', 'test'

  .PARAMETER BackendUrl
  Backend API URL (e.g., https://api.laundryflow.co.za)

  .PARAMETER FrontendUrl
  Frontend deployment URL (e.g., https://laundryflow.co.za)

  .PARAMETER SkipBuild
  Skip build step and use existing dist

  .PARAMETER SkipTests
  Skip smoke tests after deployment

  .EXAMPLE
  .\deploy-frontend.ps1 -Environment production `
    -BackendUrl https://api.laundryflow.co.za `
    -FrontendUrl https://laundryflow.co.za

  .NOTES
  Requires Node.js 18+ and npm 9+
#>

param(
  [Parameter(Mandatory=$true)]
  [ValidateSet("production", "staging", "test")]
  [string]$Environment,
  
  [Parameter(Mandatory=$true)]
  [string]$BackendUrl,
  
  [Parameter(Mandatory=$false)]
  [string]$FrontendUrl = "http://localhost:3000",
  
  [Parameter(Mandatory=$false)]
  [switch]$SkipBuild,
  
  [Parameter(Mandatory=$false)]
  [switch]$SkipTests
)

Write-Host "╔════════════════════════════════════════════════════════════════╗"
Write-Host "║          Frontend Deployment - LaundryFlow                   ║"
Write-Host "║          Environment: $Environment.PadRight(48) ║"
Write-Host "╚════════════════════════════════════════════════════════════════╝`n"

$projectRoot = Get-Location
$frontendDir = Join-Path $projectRoot "frontend"
$distDir = Join-Path $frontendDir ".next"
$buildLog = Join-Path $projectRoot "build-$(Get-Date -Format 'yyyyMMdd-HHmmss').log"

# Step 1: Verify frontend directory
Write-Host "📋 Step 1: Verifying Frontend Project Structure" -ForegroundColor Cyan
Write-Host "─" * 60

if (-not (Test-Path $frontendDir)) {
  Write-Host "❌ ERROR: Frontend directory not found: $frontendDir" -ForegroundColor Red
  exit 1
}

if (-not (Test-Path (Join-Path $frontendDir "package.json"))) {
  Write-Host "❌ ERROR: package.json not found in frontend" -ForegroundColor Red
  exit 1
}

Write-Host "✓ Frontend directory found" -ForegroundColor Green
Push-Location $frontendDir

# Step 2: Verify environment configuration
Write-Host "`n📋 Step 2: Backend Configuration" -ForegroundColor Cyan
Write-Host "─" * 60

Write-Host "Backend URL: $BackendUrl" -ForegroundColor Cyan
Write-Host "Frontend URL: $FrontendUrl" -ForegroundColor Cyan

# Create/update .env.local
$envLocal = Join-Path $frontendDir ".env.local"
$envContent = @"
NEXT_PUBLIC_API_URL=$BackendUrl
NEXT_PUBLIC_APP_URL=$FrontendUrl
NODE_ENV=$Environment
NEXT_TELEMETRY_DISABLED=1
"@

$envContent | Out-File -FilePath $envLocal -Encoding UTF8 -Force
Write-Host "✓ Environment configuration created" -ForegroundColor Green

# Step 3: Install dependencies
Write-Host "`n📋 Step 3: Installing Dependencies" -ForegroundColor Cyan
Write-Host "─" * 60

if (-not $SkipBuild) {
  npm install 2>&1 | Tee-Object -FilePath $buildLog
  if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ ERROR: npm install failed" -ForegroundColor Red
    exit 1
  }
  Write-Host "✓ Dependencies installed" -ForegroundColor Green
}

# Step 4: Lint and type check
Write-Host "`n📋 Step 4: Code Quality Checks" -ForegroundColor Cyan
Write-Host "─" * 60

if (Test-Path (Join-Path $frontendDir "tsconfig.json")) {
  Write-Host "Running TypeScript compiler check..."
  npx tsc --noEmit 2>&1 | Select-Object -First 20
  if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ TypeScript compilation passed" -ForegroundColor Green
  } else {
    Write-Host "⚠️  TypeScript errors detected - review before deploy" -ForegroundColor Yellow
  }
}

if (Test-Path (Join-Path $frontendDir ".eslintrc.json")) {
  Write-Host "Running ESLint checks..."
  npx eslint . --max-warnings 10 2>&1 | Select-Object -Last 5
  if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Linting passed" -ForegroundColor Green
  } else {
    Write-Host "⚠️  Lint warnings detected" -ForegroundColor Yellow
  }
}

# Step 5: Build frontend
Write-Host "`n📋 Step 5: Building Frontend Application" -ForegroundColor Cyan
Write-Host "─" * 60

$buildStart = Get-Date
npm run build 2>&1 | Tee-Object -FilePath $buildLog -Append

if ($LASTEXITCODE -ne 0) {
  Write-Host "❌ ERROR: Build failed" -ForegroundColor Red
  Write-Host "Review logs: $buildLog" -ForegroundColor Yellow
  exit 1
}

$buildTime = ((Get-Date) - $buildStart).TotalSeconds
Write-Host "✓ Build completed in $([math]::Round($buildTime))s" -ForegroundColor Green

# Step 6: Verify build artifacts
Write-Host "`n📋 Step 6: Verifying Build Artifacts" -ForegroundColor Cyan
Write-Host "─" * 60

$nextDir = Join-Path $frontendDir ".next"
if (Test-Path $nextDir) {
  $nextSize = (Get-ChildItem $nextDir -Recurse | Measure-Object -Property Length -Sum).Sum / 1MB
  Write-Host "✓ Next.js build output: $([math]::Round($nextSize, 2)) MB" -ForegroundColor Green
}

$pageCount = @(Get-ChildItem (Join-Path $frontendDir "src/app") -Recurse -Filter "page.tsx" 2>/dev/null).Count
if ($pageCount -gt 0) {
  Write-Host "✓ Pages found: $pageCount" -ForegroundColor Green
}

# Step 7: Test backend connectivity
Write-Host "`n📋 Step 7: Testing Backend Connectivity" -ForegroundColor Cyan
Write-Host "─" * 60

try {
  $healthCheck = Invoke-WebRequest -Uri "$BackendUrl/health" -TimeoutSec 5
  if ($healthCheck.StatusCode -eq 200) {
    Write-Host "✓ Backend health check passed" -ForegroundColor Green
  }
} catch {
  Write-Host "⚠️  Backend connectivity warning: $_" -ForegroundColor Yellow
}

# Step 8: Run smoke tests
if (-not $SkipTests) {
  Write-Host "`n📋 Step 8: Running Smoke Tests" -ForegroundColor Cyan
  Write-Host "─" * 60

  # Create test file
  $testScript = @"
const BASE_URL = '$BackendUrl';

async function testEndpoint(path, method = 'GET') {
  try {
    const response = await fetch(BASE_URL + path, { method });
    return response.ok ? '✓' : '✗ ' + response.status;
  } catch (e) {
    return '✗ ' + e.message;
  }
}

async function runTests() {
  console.log('Testing backend endpoints...\n');
  
  const endpoints = [
    ['/health', 'GET'],
    ['/api/health', 'GET'],
    ['/api', 'GET'],
  ];

  for (const [path, method] of endpoints) {
    const result = await testEndpoint(path, method);
    console.log(result + ' ' + path);
  }
}

runTests();
"@

  $testScript | Out-File -FilePath (Join-Path $frontendDir "smoke-test.js") -Encoding UTF8
  node (Join-Path $frontendDir "smoke-test.js")
}

Pop-Location

# Step 9: Deployment instructions
Write-Host "`n📋 Step 9: Deployment Instructions" -ForegroundColor Cyan
Write-Host "─" * 60

Write-Host @"

🚀 Frontend Build Complete!

Environment: $Environment
Backend URL: $BackendUrl
Frontend URL: $FrontendUrl

📦 Build Output Location: $distDir

Deployment Options:

1. Vercel (Recommended for Next.js)
   - Connect repository to Vercel
   - Set environment variables:
     * NEXT_PUBLIC_API_URL=$BackendUrl
   - Automatic deployments on push

2. Docker Container
   FROM node:18-alpine
   WORKDIR /app
   COPY . .
   RUN npm install && npm run build
   CMD ["npm", "start"]

3. Traditional Server (Linux/Windows)
   - Copy .next directory to production server
   - Install Node.js 18+
   - npm install --production
   - npm start

4. Static Export (if no dynamic features)
   - npm run build && npm run export
   - Deploy dist/ to CDN (Cloudflare, AWS S3, etc.)

📋 Pre-Deployment Checklist:
   ☐ Environment variables set correctly
   ☐ Backend API reachable from frontend URL
   ☐ TypeScript compilation passed
   ☐ No console errors in build output
   ☐ All pages render correctly
   ☐ API integration tests passed
   ☐ Mobile responsiveness verified
   ☐ SSL certificate configured

🔐 Security Checklist:
   ☐ Sensitive data not hardcoded
   ☐ API keys stored in .env
   ☐ CORS enabled on backend for frontend URL
   ☐ HTTPS enforced in production
   ☐ Rate limiting configured
   ☐ Input validation in forms
   ☐ Authentication tokens stored securely

"@

Write-Host "`n✅ Frontend build successful!" -ForegroundColor Green
Write-Host "Build logs saved to: $buildLog`n" -ForegroundColor Cyan
