# LaundryFlow SA - Port Configuration Guide

## 📍 Local Development Ports

### Default Port Configuration

| Service | Port | Environment Variable | Start Command |
|---------|------|----------------------|----------------|
| **Frontend (Next.js)** | `3001` | `PORT=3001` | `npm run dev` |
| **Backend API** | `3000` | `PORT=3000` | `npm run dev` |
| **WhatsApp Bot** | `3002` | `PORT=3002` | `npm run dev` |
| **Database (Prisma)** | `5432` | `DATABASE_URL` | See `.env` |

---

## 🚀 Quick Start (All Services)

### Terminal 1: Backend API
```bash
cd backend
npm run dev
# Runs on http://localhost:3000
```

### Terminal 2: Frontend (Demo & Dashboard)
```bash
cd frontend
PORT=3001 npm run dev
# Runs on http://localhost:3001
# Access demo at: http://localhost:3001/demo
```

### Terminal 3: WhatsApp Bot
```bash
cd bot
npm run dev
# Runs on http://localhost:3002
# Webhook: http://localhost:3002/webhook
```

---

## 📱 Service URLs

### Frontend
- **Dashboard**: http://localhost:3001
- **Demo Page**: http://localhost:3001/demo
- **Customers**: http://localhost:3001/customers
- **Orders**: http://localhost:3001/orders
- **Loyalty**: http://localhost:3001/loyalty
- **Complexes**: http://localhost:3001/complexes

### Backend API
- **Base URL**: http://localhost:3000/api
- **Health Check**: http://localhost:3000/health
- **Scheduling**: http://localhost:3000/api/scheduling
  - Available Slots: `/available-slots?date=YYYY-MM-DD`
  - Current Stage: `/current-stage`
  - Weekly Outlook: `/weekly-outlook`
  - Reschedule Affected: `POST /reschedule-affected`

### Bot (WhatsApp)
- **Webhook**: http://localhost:3002/webhook
- **Health Check**: http://localhost:3002/health

---

## 🔧 Environment Variables

### Backend (.env)
```bash
NODE_ENV=development
PORT=3000
DATABASE_URL=prisma+postgres://...
JWT_SECRET=your_secret_key
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_TOKEN=your_whatsapp_token
ESKOM_API_KEY=your_eskom_api_key
BULKSMS_USERNAME=your_bulksms_username
BULKSMS_PASSWORD=your_bulksms_password
BACKEND_URL=http://localhost:3000
```

### Frontend (.env.local)
```bash
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### Bot (.env)
```bash
NODE_ENV=development
PORT=3002
BACKEND_URL=http://localhost:3000
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_TOKEN=your_whatsapp_token
VERIFY_TOKEN=your_verify_token
```

---

## 🌐 Production Deployment Ports

### Render (Backend & Bot)
- Backend runs on Render's assigned port (usually auto)
- Bot runs on Render's assigned port (usually auto)
- Both exposed via render.com subdomains

### Vercel (Frontend)
- Frontend runs on Vercel's infrastructure
- Auto-assigned HTTPS URL

---

## ⚠️ Port Conflict Resolution

If a port is already in use, you'll see an error like:
```
Error: listen EADDRINUSE: address already in use :::3000
```

### Kill Process on Port
**Windows (PowerShell):**
```powershell
# Find process on port 3000
Get-NetTCPConnection -LocalPort 3000

# Kill it
Stop-Process -Id <PID> -Force
```

**Mac/Linux:**
```bash
# Find process on port 3000
lsof -i :3000

# Kill it
kill -9 <PID>
```

---

## 📋 Verification Checklist

- [ ] Backend running on port 3000
- [ ] Frontend running on port 3001
- [ ] Bot running on port 3002
- [ ] Database connection verified
- [ ] Frontend can reach backend API
- [ ] Bot can reach backend API
- [ ] No port conflicts
- [ ] Environment variables configured

---

## 🧪 Test Endpoints

### Backend Health
```bash
curl http://localhost:3000/health
```

### Available Time Slots
```bash
curl "http://localhost:3000/api/scheduling/available-slots?date=2026-03-08"
```

### Current Load Shedding Stage
```bash
curl http://localhost:3000/api/scheduling/current-stage
```

### Bot Health
```bash
curl http://localhost:3002/health
```

---

## 📊 Demo Data

Access the interactive demo at: **http://localhost:3001/demo**

Features:
- ✅ Dashboard with live charts
- ✅ Customer management
- ✅ Loyalty program analytics
- ✅ Complex/bulk pickup management
- ✅ Load shedding outlook
- ✅ Notification logs

---

## 🆘 Troubleshooting

### Issue: Frontend can't reach backend
**Solution:** Check `NEXT_PUBLIC_API_URL` in frontend/.env.local

### Issue: Bot can't send messages
**Solution:** Verify WhatsApp credentials in bot/.env

### Issue: Database connection failed
**Solution:** Check DATABASE_URL and ensure PostgreSQL is running

### Issue: Load shedding data not loading
**Solution:** Verify ESKOM_API_KEY is configured correctly

---

**Last Updated:** March 7, 2026
**Status:** ✅ All services configured and tested
