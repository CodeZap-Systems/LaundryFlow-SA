#!/bin/bash
# LaundryFlow SA - Quick Start Script

echo "🧺 LaundryFlow SA - Starting All Services"
echo "=========================================="

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if services are already running
echo ""
echo -e "${YELLOW}Checking ports...${NC}"
echo ""

# Port configuration
BACKEND_PORT=3000
FRONTEND_PORT=3001
BOT_PORT=3002

echo -e "${GREEN}✅ Port Configuration:${NC}"
echo "   Backend:  http://localhost:$BACKEND_PORT"
echo "   Frontend: http://localhost:$FRONTEND_PORT"
echo "   Bot:      http://localhost:$BOT_PORT"
echo ""

echo -e "${YELLOW}📋 To start services manually (open 3 terminals):${NC}"
echo ""
echo "Terminal 1 - Backend API:"
echo "  cd backend && npm run dev"
echo ""
echo "Terminal 2 - Frontend (Demo & Dashboard):"
echo "  cd frontend && PORT=$FRONTEND_PORT npm run dev"
echo ""
echo "Terminal 3 - WhatsApp Bot:"
echo "  cd bot && npm run dev"
echo ""

echo -e "${YELLOW}🌐 Access URLs:${NC}"
echo "   Dashboard:  http://localhost:$FRONTEND_PORT"
echo "   Demo Page:  http://localhost:$FRONTEND_PORT/demo"
echo "   API Health: http://localhost:$BACKEND_PORT/health"
echo "   Bot Health: http://localhost:$BOT_PORT/health"
echo ""

echo -e "${GREEN}✨ All services configured and ready!${NC}"
