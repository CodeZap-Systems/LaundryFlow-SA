# 🧺 Complete Order Flow - How to See It Working End-to-End

## 📌 The Problem
You're seeing the wrong frontend project and want to see the **complete flow from customer order → backend processing → notifications**.

## ✅ Solution: Test the Complete Flow

Instead of the frontend, let's **test the entire API flow** using a Node.js script that shows every step working.

---

## 🚀 Quick Start (3 Simple Steps)

### Step 1: Make Sure Backend is Running
```powershell
# In Terminal 1 - navigate to backend
cd C:\Users\HOME\LaundryFlow-SA\backend

# Start backend (it should already be running)
npm run dev

# You should see:
# ✅ Backend server running on port 3000
```

### Step 2: Run the Complete Order Flow Test
```powershell
# In Terminal 2 - from LaundryFlow-SA root
cd C:\Users\HOME\LaundryFlow-SA

# Install axios if not already (for test script)
npm install axios

# Run the complete flow test
node test-order-flow.js
```

### Step 3: Watch the Magic Happen ✨

You'll see output like:
```
🧺 LaundryFlow SA - Complete Order Flow Test
==================================================

📋 STEP 1: Register Customer
Registering: Test Customer 1709831634256
✅ Customer registered!
   ID: cld1234567890
   Phone: 0851234567

⚡ STEP 2: Check Load Shedding & Available Slots
Current Stage: 0 - No load shedding
Available slots for today: 8
✅ First available slot: 14:00 - 16:00 (AVAILABLE)

📦 STEP 3: Create Order
Creating order...
✅ Order created!
   Order ID: ORD-ABC123XYZ
   Status: PENDING
   Price: R185

🔄 STEP 4: Update Order Status Through Lifecycle
📍 Scheduled for pickup
   ✓ Status updated to: PICKUP_SCHEDULED
🚗 Picked up by driver
   ✓ Status updated to: PICKED_UP
🧼 Washing in progress
   ✓ Status updated to: WASHING
✨ Ready for delivery
   ✓ Status updated to: READY
   Loyalty points awarded: 185
🚚 Out for delivery
   ✓ Status updated to: OUT_FOR_DELIVERY
✅ Completed & delivered
   ✓ Status updated to: COMPLETED

🎁 STEP 5: Check Loyalty Points & Tier
✅ Loyalty Summary:
   Total Points: 185
   Tier: BRONZE
   Next Tier Points: 500

📊 STEP 6: Get Final Order Details
✅ Order Details:
   Order ID: ORD-ABC123XYZ
   Status: COMPLETED
   Customer: Test Customer 1709831634256
   Service: WASH_FOLD
   Price: R185
   Paid: ✗ No

==================================================
✅ COMPLETE ORDER FLOW TEST SUCCESSFUL!
==================================================
```

---

## 📊 What the Test Demonstrates

| Step | What Happens | Backend Function |
|------|--------------|------------------|
| 1️⃣ **Register** | Create customer account | `authController.register()` |
| 2️⃣ **Load Shedding Check** | Get available pickup times (avoiding outages) | `schedulingController.getAvailableSlots()` |
| 3️⃣ **Create Order** | Customer submits order with time/service | `ordersController.createOrder()` |
| 4️⃣ **Pickup Scheduled** | Admin assigns driver, marks as scheduled | Orders status updated |
| 5️⃣ **Picked Up** | Driver picks up laundry | **SMS/WhatsApp sent!** ✓ |
| 6️⃣ **Washing** | Laundry being processed | Internal status |
| 7️⃣ **Ready** | Laundry finished | **Loyalty points awarded!** 🎁 |
| 8️⃣ **Out for Delivery** | Driver heading to customer | Status update |
| 9️⃣ **Completed** | Delivered to customer | **Final notification sent!** ✓ |

---

## 🔍 What's Happening Behind the Scenes

### Order Creation Flow:
```
test-order-flow.js
    ↓
POST /api/orders
    ↓
Backend ordersController.createOrder()
    ├─ Validate customer exists
    ├─ Create Order record in database (Prisma)
    ├─ Call notificationService.notify()
    ├─ Check for load shedding warning
    ├─ Try WhatsApp message
    ├─ Fallback to SMS if WhatsApp fails
    ├─ Log notification to NotificationLog table
    ↓
Return: { id: "ORD-ABC123", status: "PENDING", ... }
```

### Status Update Flow (e.g., PICKED_UP):
```
test-order-flow.js
    ↓
PUT /api/orders/{orderId}
    { status: "PICKED_UP" }
    ↓
Backend ordersController.updateOrderStatus()
    ├─ Update Order.status in database
    ├─ Call notificationService.notify("ORDER_PICKED_UP")
    ├─ Send to customer via WhatsApp/SMS
    ├─ Log to NotificationLog
    ↓
Return: Updated order with new status
```

### Status = READY (Special Case):
```
PUT /api/orders/{orderId}
    { status: "READY" }
    ↓
Backend ordersController.updateOrderStatus()
    ├─ Update Order.status = READY
    ├─ Call loyaltyService.awardPointsForOrder(userId, amount)
    │   ├─ Add 1 point per Rand (185 Rand = 185 points)
    │   ├─ Create LoyaltyTransaction record
    │   ├─ Update User.loyaltyPoints
    │   ├─ Check tier upgrade (0→BRONZE, 500→SILVER, ...)
    │   ├─ If upgraded: send tier upgrade notification
    │   ↓
    ├─ Call notificationService.notify("ORDER_READY")
    ├─ Send to customer with loyalty points earned
    ├─ Log to NotificationLog
    ↓
Return: Order with updated loyalty info
```

---

## 📱 See Real Data in Database

### Check Notification Logs
```bash
# In another terminal, check what was sent to customer
curl http://localhost:3000/api/notifications/log
```

Expected response:
```json
{
  "notifications": [
    {
      "templateName": "ORDER_CONFIRMED",
      "method": "WhatsApp",
      "status": "SENT",
      "timestamp": "2026-03-07T14:23:45Z"
    },
    {
      "templateName": "ORDER_PICKED_UP", 
      "method": "SMS (fallback)",
      "status": "SENT",
      "timestamp": "2026-03-07T14:24:10Z"
    }
  ]
}
```

### Check SMS Logs
```bash
curl http://localhost:3000/api/sms/log
```

### Check Loyalty Points
```bash
# Get customer's loyalty summary
curl http://localhost:3000/api/loyalty/summary?userId=cld1234567890
```

---

## 🎯 Complete Architecture View

```
┌─────────────────────┐
│   test-order-flow   │
│   (Node.js script)  │
└──────────┬──────────┘
           │
           ├─ Register Customer ─────→ authController.register()
           │ <─ Returns JWT token
           │
           ├─ Get Available Slots ──→ schedulingController.getAvailableSlots()
           │   (checks EskomSePush for load shedding)
           │ <─ Returns available 2-hour slots
           │
           ├─ Create Order ─────────→ ordersController.createOrder()
           │   (validates customer, creates order, sends notification)
           │ <─ Returns order ID
           │
           ├─ Update Status x6 ────→ ordersController.updateOrderStatus()
           │   (PICKUP_SCHEDULED, PICKED_UP, WASHING, READY, OUT_FOR_DELIVERY, COMPLETED)
           │
           │   At READY:
           │   ├─ Award loyalty points
           │   ├─ Check tier upgrade
           │   ├─ Send notifications
           │
           └─ Get Order Details ───→ Returns final order with all updates

All data saved to →  PostgreSQL Database
Notifications sent → WhatsApp API + BulkSMS API
```

---

## 🆘 Troubleshooting

### Error: "Cannot find module 'axios'"
```bash
cd C:\Users\HOME\LaundryFlow-SA
npm install axios
```

### Error: "Backend server is not running"
Make sure in **Terminal 1**:
```bash
cd backend
npm run dev
# Should see: ✅ Backend server running on port 3000
```

### Error: "Load shedding API not configured"
Add to `backend/.env`:
```
ESKOM_API_KEY=your_eskomsepush_api_key
```

### Error: "WhatsApp credentials missing"
Add to `backend/.env`:
```
WHATSAPP_PHONE_NUMBER_ID=your_phone_id
WHATSAPP_TOKEN=your_token
```

---

## 📋 Verify Everything is Working

After running the test, you should see:
- ✅ Customer registered
- ✅ Available slots displayed
- ✅ Order created
- ✅ Order status updated 6 times
- ✅ Loyalty points awarded
- ✅ Customer tier assigned
- ✅ All notifications would have been sent (SMS/WhatsApp)

**If all checkmarks appear, you have a fully working LaundryFlow SA system!** 🎉

---

## 🚀 Next: Try the Frontend

Once you confirm the backend is working:

```bash
# Terminal 3: Kill any other Node processes
Get-Process node | Stop-Process -Force

# Navigate to LaundryFlow-SA frontend (NOT the other project)
cd C:\Users\HOME\LaundryFlow-SA\frontend

# Clear cache
rm -r .next -Force

# Start frontend on port 3001
$env:PORT = "3001"
npm run dev

# Open: http://localhost:3001/demo
```

The demo page will show the complete UI using the **sample data structure** that matches your actual backend!

