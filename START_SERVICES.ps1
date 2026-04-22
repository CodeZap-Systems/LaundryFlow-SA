# LaundryFlow SA - Quick Start Script (Windows PowerShell)

Write-Host "🧺 LaundryFlow SA - Service Configuration" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# Port configuration
$BACKEND_PORT = 3000
$FRONTEND_PORT = 3001
$BOT_PORT = 3002

Write-Host "✅ Port Configuration:" -ForegroundColor Green
Write-Host "   Backend:  http://localhost:$BACKEND_PORT" -ForegroundColor White
Write-Host "   Frontend: http://localhost:$FRONTEND_PORT" -ForegroundColor White
Write-Host "   Bot:      http://localhost:$BOT_PORT" -ForegroundColor White
Write-Host ""

Write-Host "📋 To start services manually (open 3 PowerShell terminals):" -ForegroundColor Yellow
Write-Host ""
Write-Host "Terminal 1 - Backend API:" -ForegroundColor Green
Write-Host "  cd backend" -ForegroundColor Gray
Write-Host "  npm run dev" -ForegroundColor Gray
Write-Host ""

Write-Host "Terminal 2 - Frontend (Demo & Dashboard):" -ForegroundColor Green
Write-Host "  cd frontend" -ForegroundColor Gray
Write-Host "  `$env:PORT = `"$FRONTEND_PORT`"; npm run dev" -ForegroundColor Gray
Write-Host ""

Write-Host "Terminal 3 - WhatsApp Bot:" -ForegroundColor Green
Write-Host "  cd bot" -ForegroundColor Gray
Write-Host "  npm run dev" -ForegroundColor Gray
Write-Host ""

Write-Host "🌐 Access URLs:" -ForegroundColor Yellow
Write-Host "   Dashboard:  http://localhost:$FRONTEND_PORT" -ForegroundColor Cyan
Write-Host "   Demo Page:  http://localhost:$FRONTEND_PORT/demo" -ForegroundColor Cyan
Write-Host "   API Health: http://localhost:$BACKEND_PORT/health" -ForegroundColor Cyan
Write-Host "   Bot Health: http://localhost:$BOT_PORT/health" -ForegroundColor Cyan
Write-Host ""

Write-Host "⚠️  Port Issues?" -ForegroundColor Yellow
Write-Host "   If a port is in use, kill the process:" -ForegroundColor Gray
Write-Host "   Get-NetTCPConnection -LocalPort $BACKEND_PORT" -ForegroundColor Gray
Write-Host "   Stop-Process -Id <PID> -Force" -ForegroundColor Gray
Write-Host ""

Write-Host "✨ All services configured and ready!" -ForegroundColor Green
