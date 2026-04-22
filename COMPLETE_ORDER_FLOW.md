# 🧺 LaundryFlow SA - Complete Order Flow Visualization

## 📊 Full Order Lifecycle: From Customer Order to Delivery

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                       CUSTOMER PLACES ORDER                                      │
└─────────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────────┐
│  STEP 1: LOAD SHEDDING CHECK                                                    │
│  ────────────────────────────────────────────                                   │
│  Frontend calls: GET /api/scheduling/available-slots?date=2026-03-07            │
│                                                                                  │
│  Backend:                                                                        │
│    1. Calls loadSheddingService.getAvailableTimeSlots()                         │
│    2. Fetches EskomSePush API for outages (cached 30min)                        │
│    3. Marks slots: AVAILABLE ✅ / RISKY ⚠️ / OUTAGE ❌                           │
│    4. Returns: [                                                                 │
│         { time: "2026-03-07T14:00:00Z", status: "AVAILABLE" },                  │
│         { time: "2026-03-07T16:00:00Z", status: "RISKY" },                      │
│         { time: "2026-03-07T18:00:00Z", status: "OUTAGE" }                      │
│       ]                                                                          │
│                                                                                  │
│  Frontend: Displays "Today 2pm ✅ / Today 4pm ⚠️ / Tomorrow slots..."           │
└─────────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────────┐
│  STEP 2: CUSTOMER SELECTS SERVICE & TIME                                        │
│  ───────────────────────────────────────────                                    │
│  Frontend sends:                                                                 │
│    POST /api/orders                                                             │
│    {                                                                             │
│      "customerId": "cld1234567",                                                │
│      "service": "WASH_FOLD",                                                    │
│      "pickupAddress": "123 Main St, Johannesburg",                              │
│      "pickupTime": "2026-03-07T14:00:00Z",                                      │
│      "price": 185                                                               │
│    }                                                                             │
│                                                                                  │
│  Backend (orders.js controller):                                                │
│    1. Validates customer exists                                                 │
│    2. Creates Order record (status: PENDING)                                    │
│    3. Saves to database via Prisma                                              │
│    4. Calls notificationService.notify()                                        │
│    5. Returns: { id: "ORD-A1B2C3", status: "PENDING", ... }                     │
└─────────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────────┐
│  STEP 3: SEND ORDER CONFIRMATION NOTIFICATION                                   │
│  ───────────────────────────────────────────────                                │
│  notificationService.notify():                                                  │
│                                                                                  │
│    1. Load user: { phone: "0851234567", smsOnly: false }                        │
│    2. Load template: ORDER_CONFIRMED                                            │
│    3. Check if load shedding at pickup time:                                    │
│       - If YES: Add warning "⚡ Load shedding during pickup..."                  │
│    4. Try WhatsApp first:                                                       │
│       - POST https://graph.instagram.com/v18.0/.../messages                     │
│       - Message: "Order #A1B2C3 confirmed!..."                                  │
│    5. If WhatsApp fails → Auto-fallback to SMS:                                 │
│       - POST https://api.bulksms.com/v1/messages                                │
│       - Uses BulkSMS South Africa API                                           │
│    6. Log to NotificationLog table                                              │
│                                                                                  │
│  Customer receives: WhatsApp message with order details                         │
└─────────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────────┐
│  STEP 4: DRIVER ASSIGNED & PICKS UP LAUNDRY                                     │
│  ──────────────────────────────────────────                                     │
│  Admin/System updates:                                                          │
│    PUT /api/orders/{orderId}                                                    │
│    { "status": "PICKED_UP", "driverId": "drv-xyz789" }                          │
│                                                                                  │
│  Backend:                                                                        │
│    1. Update Order.status = "PICKED_UP"                                         │
│    2. Assign driver                                                             │
│    3. Call notificationService.notify("ORDER_PICKED_UP")                        │
│    4. Send notification to customer                                             │
│                                                                                  │
│  Customer receives: "Your laundry was collected! ✅"                            │
└─────────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────────┐
│  STEP 5: PROCESSING (WASHING)                                                   │
│  ────────────────────────                                                       │
│  Admin updates:                                                                  │
│    PUT /api/orders/{orderId}                                                    │
│    { "status": "WASHING" }                                                      │
│                                                                                  │
│  Backend:                                                                        │
│    1. Update status to WASHING                                                  │
│    2. No notification sent (internal status)                                    │
└─────────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────────┐
│  STEP 6: LAUNDRY READY FOR DELIVERY                                             │
│  ──────────────────────────────────                                             │
│  Admin updates:                                                                  │
│    PUT /api/orders/{orderId}                                                    │
│    { "status": "READY" }                                                        │
│                                                                                  │
│  Backend (orders.js):                                                           │
│    1. Update status to READY                                                    │
│    2. Call loyaltyService.awardPointsForOrder(userId, amount=185)              │
│       → Adds 1 point per Rand spent (185 points)                               │
│       → Creates LoyaltyTransaction record                                       │
│       → Checks tier: 0→BRONZE, 500→SILVER, 1000→GOLD, 2000→PLATINUM            │
│    3. If tier upgraded → notify with: "Congrats! You're now GOLD! 🏆"           │
│    4. Send ORDER_READY notification                                             │
│    5. Return order with updated loyalty data                                    │
│                                                                                  │
│  Customer receives:                                                              │
│    WhatsApp: "Your laundry is ready! Out for delivery soon 🧺"                  │
│    + Loyalty notification: "185 points earned! Total: 450 💰"                   │
└─────────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────────┐
│  STEP 7: OUT FOR DELIVERY                                                       │
│  ────────────────────────                                                       │
│  Admin updates:                                                                  │
│    PUT /api/orders/{orderId}                                                    │
│    { "status": "OUT_FOR_DELIVERY" }                                             │
│                                                                                  │
│  Backend:                                                                        │
│    1. Update status                                                             │
│    2. No notification sent (already notified when READY)                        │
└─────────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────────┐
│  STEP 8: DELIVERED & ORDER COMPLETE                                             │
│  ──────────────────────────────────                                             │
│  Admin updates:                                                                  │
│    PUT /api/orders/{orderId}                                                    │
│    { "status": "COMPLETED", "isPaid": true }                                    │
│                                                                                  │
│  Backend (orders.js):                                                           │
│    1. Update status to COMPLETED                                                │
│    2. Mark as paid (isPaid = true)                                              │
│    3. Send notificationService.notify("ORDER_DELIVERED"):                       │
│       Message: "Delivered! Invoice: R185. Pay: [link]"                          │
│       + Include payment link                                                    │
│    4. Log transaction                                                           │
│                                                                                  │
│  Customer receives:                                                              │
│    WhatsApp: "Delivered! Invoice: R185 📦"                                      │
│    "Payment required: [link to payment page]"                                   │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Special Cases

### **Load Shedding Impact Example:**

```
Customer's pickup time falls during outage:

1. Order created for 6 PM pickup
2. System detects load shedding 5:30-7:30 PM
3. Notification includes: "⚡ Load shedding during pickup. 
   Driver will collect on time. Washing may be delayed 2-3 hours."

Later, admin/cron runs:
   POST /api/scheduling/reschedule-affected
   
4. System finds all affected orders
5. Finds next AVAILABLE slot: Tomorrow 2 PM
6. Updates order with new time
7. Sends SMS: "Your 6 PM pickup moved to Tomorrow 2 PM due to load shedding"
8. Customer gets advance notice
```

### **Loyalty Tier Upgrade Example:**

```
Customer with 450 points completes R550 order:

1. Order status → READY
2. loyaltyService.awardPointsForOrder(userId, 550)
3. Customer now has 450 + 550 = 1000 points
4. Tier calculation: 1000 points → GOLD tier ✨
5. Previous tier was SILVER, now GOLD → TIER_UPGRADED notification sent
6. Message: "Congrats! You're now GOLD! 🏆
   Benefits: Priority pickup, exclusive discounts, early access"
```

### **Complex Bulk Pickup Example:**

```
Setup: Sandton Heights has 48 residents
Pickup scheduled: Every Monday & Friday at 8:00 AM

Monday 6 AM:
├─ complexService.scheduleWeeklyBulkPickups()
├─ Creates BulkPickup record for all active complexes
└─ All 48 residents' orders grouped for Monday 8 AM

Monday 7:45 AM:
├─ complexService.sendBulkPickupBroadcast()
├─ Takes all orders for pickup
├─ Sends WhatsApp reminder to all residents:
│   "📦 Pickup reminder! Bulk pickup at 8 AM.
│     Ensure your bag is at the gate. Reply LAUNDRY to confirm"
└─ Residents can confirm readiness

Monday 9 AM:
├─ All orders picked up together
├─ Bulk discount applied (12% for Sandton Heights)
└─ Cost savings passed to residents
```

---

## 📱 API Flow Diagram

```
FRONTEND                          BACKEND API                    DATABASE
   │                                  │                            │
   ├─ GET /scheduling/...─────────→ │                            │
   │                                  ├─ Call loadSheddingService  │
   │                                  ├─ Check cache (30min)       │
   │                                  ├─ Call EskomSePush API      │
   │                                  │ (Free tier: 50 calls/day)   │
   │                                  ├─ Mark slots with status    │
   │ ←──────── Available slots ──────┤                            │
   │                                  │                            │
   ├─ POST /orders ──────────────────→ │                            │
   │  (service, time, address)         ├─ Create Order ────────────→ 
   │                                  │ (save to DB)              │
   │                                  ├─ Call notificationService  │
   │                                  ├─ Check user.smsOnly      │
   │                                  ├─ Try WhatsApp API         │
   │                                  ├─ Fallback: SMS (BulkSMS)   │
   │                                  ├─ Log notification ────────→
   │                                  │ (NotificationLog table)    │
   │ ←─────── Order created ────────┤                            │
   │                                  │                            │
   │                                  │ ⏰ Later: Admin updates    │
   │                                  │   status = PICKED_UP       │
   │                                  ├─ Notify customer ─────────→ SMS/WhatsApp
   │                                  │                            │
   │                                  │ ⏰ Later: status = READY    │
   │                                  ├─ Award loyalty points ────→
   │                                  │   (LoyaltyTransaction)     │
   │                                  ├─ Update user tier ────────→
   │                                  │ (if points >= threshold)   │
   │                                  ├─ Notify customer          │
   │                                  │ (ORDER_READY +            │
   │                                  │  LOYALTY_EARNED)          │
   │                                  │                            │
   │ ← GET /orders ─────────────────→ │ ← Query orders ──────────→
   │  (Dashboard shows progress)       │                            │
   │                                  │                            │
```

---

## 🧪 How to Test End-to-End

### **Option 1: Use Postman Collection**
1. Import: `LaundryFlow_SA_API_Collection.json`
2. Set `{{BASE_URL}} = http://localhost:3000`
3. Set JWT token in Authorization
4. Follow flow in order: Register → Login → Create Order → Update Status

### **Option 2: Use cURL**
```bash
# 1. Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "phone": "0851234567",
    "password": "test123",
    "role": "CUSTOMER",
    "address": "Test Address"
  }'

# 2. Get available slots
curl "http://localhost:3000/api/scheduling/available-slots?date=2026-03-07"

# 3. Create order (replace CUSTOMER_ID and TOKEN)
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "customerId": "CUSTOMER_ID",
    "service": "WASH_FOLD",
    "pickupAddress": "123 Main St",
    "pickupTime": "2026-03-07T14:00:00Z",
    "price": 185
  }'

# 4. Update status (replace ORDER_ID and TOKEN)
curl -X PUT http://localhost:3000/api/orders/ORDER_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{ "status": "PICKED_UP" }'
```

### **Option 3: Check What's Happening**
```bash
# View notification logs
curl http://localhost:3000/api/notifications/log

# Check current load shedding
curl http://localhost:3000/api/scheduling/current-stage

# Check weekly outlook
curl http://localhost:3000/api/scheduling/weekly-outlook
```

---

## ✅ Complete Flow Checklist

- [ ] Backend running on port 3000
- [ ] Database connected (Prisma)
- [ ] Load shedding API key configured
- [ ] WhatsApp credentials configured
- [ ] BulkSMS credentials configured
- [ ] Register a test customer
- [ ] View available time slots
- [ ] Create an order
- [ ] See order confirmation notification
- [ ] Update order status
- [ ] See loyalty points awarded
- [ ] Check notification log

**Once all checked: You have a fully functional LaundryFlow SA system! 🎉**
