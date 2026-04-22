# 🧺 LaundryFlow SA - Complete Service Setup Guide

## 🚀 Quick Start (3 Terminals)

### Terminal 1: Backend API (Port 3000)
```bash
cd backend
npm install  # first time only
npm run dev
```
✅ Backend ready at: `http://localhost:3000`

---

### Terminal 2: Frontend Demo & Dashboard (Port 3001)
```bash
cd frontend
npm install  # first time only
PORT=3001 npm run dev
```
✅ Frontend ready at: `http://localhost:3001`
📱 Demo Page at: `http://localhost:3001/demo`

---

### Terminal 3: WhatsApp Bot (Port 3002)
```bash
cd bot
npm install  # first time only
npm run dev
```
✅ Bot ready at: `http://localhost:3002`

---

## 📍 Port Reference

| Service | Port | URL | Purpose |
|---------|------|-----|---------|
| Backend API | **3000** | http://localhost:3000 | All API endpoints & scheduling |
| Frontend | **3001** | http://localhost:3001 | Dashboard, demo, customer management |
| Bot | **3002** | http://localhost:3002 | WhatsApp webhook endpoint |

---

## 🌐 Access Points

### Frontend
- **Main Dashboard**: http://localhost:3001
- **Demo Page**: http://localhost:3001/demo ⭐ START HERE
- **Customers**: http://localhost:3001/customers
- **Orders**: http://localhost:3001/orders
- **Loyalty Program**: http://localhost:3001/loyalty
- **Complexes**: http://localhost:3001/complexes
- **Drivers**: http://localhost:3001/drivers

### Backend API
- **Health Check**: http://localhost:3000/health
- **Scheduling Endpoints**: http://localhost:3000/api/scheduling
  - `/available-slots?date=YYYY-MM-DD`
  - `/current-stage`
  - `/weekly-outlook`
  - `POST /reschedule-affected`

### Bot Webhook
- **Webhook URL**: http://localhost:3002/webhook
- **Health Check**: http://localhost:3002/health

---

## ⚙️ Environment Files

### Backend (.env)
```
DATABASE_URL=prisma+postgres://...
PORT=3000
JWT_SECRET=your_secret_key
WHATSAPP_PHONE_NUMBER_ID=your_id
WHATSAPP_TOKEN=your_token
ESKOM_API_KEY=your_api_key
BULKSMS_USERNAME=your_username
BULKSMS_PASSWORD=your_password
BACKEND_URL=http://localhost:3000
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NEXT_PUBLIC_APP_URL=http://localhost:3001
```

### Bot (.env)
```
PORT=3002
BACKEND_URL=http://localhost:3000
WHATSAPP_PHONE_NUMBER_ID=your_id
WHATSAPP_TOKEN=your_token
VERIFY_TOKEN=your_token
```

---

## 🧪 Test the System

### 1. Check Backend Health
```bash
curl http://localhost:3000/health
# Response: { "status": "ok", "message": "Backend API is running" }
```

### 2. Get Available Pickup Times
```bash
curl "http://localhost:3000/api/scheduling/available-slots?date=2026-03-08"
```

### 3. Check Current Load Shedding Stage
```bash
curl http://localhost:3000/api/scheduling/current-stage
```

### 4. View Bot Health
```bash
curl http://localhost:3002/health
# Response: { "status": "ok" }
```

### 5. Visit Demo Page
Open browser: `http://localhost:3001/demo`
- See sample data for all features
- Interactive charts and tables
- Real-time notifications

---

## 🔧 Troubleshooting

### Port Already in Use
If you get `EADDRINUSE: address already in use :::3000`:

**PowerShell (Windows):**
```powershell
# Find process using port 3000
Get-NetTCPConnection -LocalPort 3000

# Kill it
Stop-Process -Id <PID> -Force
```

**Mac/Linux:**
```bash
lsof -i :3000
kill -9 <PID>
```

### Frontend Can't Reach Backend
**Check:** `frontend/.env.local`
```
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### Bot Can't Send Messages
**Check:** `bot/.env`
```
WHATSAPP_PHONE_NUMBER_ID=your_correct_id
WHATSAPP_TOKEN=your_correct_token
```

### Load Shedding Data Not Loading
**Check:** `backend/.env`
```
ESKOM_API_KEY=your_correct_key
```

---

## 📦 Services Summary

### ✅ What's Included

**Backend (Port 3000)**
- Express.js API server
- Prisma ORM with PostgreSQL
- JWT authentication
- Order, delivery, loyalty management
- Load shedding integration (EskomSePush)
- SMS/WhatsApp notifications
- Scheduling & rescheduling system

**Frontend (Port 3001)**
- Next.js 14 dashboard
- React 19 with TypeScript
- Tailwind CSS styling
- Recharts visualizations
- Interactive demo page
- Customer management
- Loyalty analytics
- Complex/bulk pickup management

**Bot (Port 3002)**
- WhatsApp Cloud API integration
- State machine conversation flow
- Dynamic time slot selection
- Load shedding awareness
- Order creation & tracking
- Automatic SMS fallback

---

## 📊 Demo Page Features

Access at: **http://localhost:3001/demo**

### Tabs:
1. **Dashboard** - KPIs, charts, recent orders
2. **Customers** - Customer directory with loyalty tiers
3. **Loyalty** - Points, tier distribution, rewards
4. **Complexes** - Bulk pickups, residents, schedules
5. **Load Shedding** - 7-day outage outlook
6. **Notifications** - SMS/WhatsApp delivery logs

---

## 🎯 Next Steps

1. **Start all 3 terminals** (follow Quick Start above)
2. **Visit demo page**: http://localhost:3001/demo
3. **Explore dashboard**: http://localhost:3001
4. **Test API endpoints** (see Test the System)
5. **Review code** in `/backend`, `/frontend`, `/bot`

---

## 📚 Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Frontend (Port 3001)              │
│         Next.js Dashboard + Demo Page               │
└─────────────────────────────────────────────────────┘
                     ↓
         (API calls to localhost:3000)
                     ↓
┌─────────────────────────────────────────────────────┐
│                Backend API (Port 3000)              │
│  Express.js + Prisma + PostgreSQL                   │
│  - Orders, Loyalty, Complexes                       │
│  - Load Shedding Integration                        │
│  - Notifications (SMS/WhatsApp)                     │
└─────────────────────────────────────────────────────┘
         ↓                          ↓
    EskomSePush              WhatsApp/BulkSMS
    (Load Shedding)          (Notifications)

┌─────────────────────────────────────────────────────┐
│                  Bot (Port 3002)                    │
│         WhatsApp Chat + Order Creation              │
└─────────────────────────────────────────────────────┘
```

---

## 🆘 Support

For issues with:
- **API errors**: Check `backend/logs` or terminal output
- **Database**: Verify DATABASE_URL in backend/.env
- **WhatsApp**: Verify credentials in bot/.env
- **Load Shedding**: Check ESKOM_API_KEY in backend/.env
- **SMS**: Check BULKSMS credentials in backend/.env

---

**Last Updated:** March 7, 2026  
**Status:** ✅ All services configured and ready to run
