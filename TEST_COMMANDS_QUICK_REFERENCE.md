# 🧪 Quick Test Commands Reference

## Run These Commands to Test Everything

### Step 1: Generate Test Data (5 minutes)

```bash
cd backend
node test-data-for-qa.js
```

Creates:

- 1 business operator
- 4 services
- 3 drivers
- 4 customers with order history
- 20+ orders (completed & pending)

### Step 2: Start Services

**Terminal 1: Backend**

```bash
cd backend
npm run dev
```

Runs on: http://localhost:3001

**Terminal 2: Frontend**

```bash
cd frontend
npm run dev
```

Runs on: http://localhost:3000

### Step 3: Run Automated Test (3 minutes)

```bash
cd backend
node test-booking-flow.js
```

Tests complete WhatsApp booking flow end-to-end

### Step 4: Manual Testing

**Test URLs:**

- Booking Page: http://localhost:3000/booking
- Customer Login: http://localhost:3000/customer/login
- Operator Dashboard: http://localhost:3001/operator
- Orders: http://localhost:3001/operator/orders
- Drivers: http://localhost:3001/operator/drivers
- Customers: http://localhost:3001/operator/customers

**Test Login Credentials:**

- Operator: +27821234567 / laundry123456
- Customer: +27761234567 / Alice Johnson123456

### Step 5: Verify Everything

Use `QA_TESTING_CHECKLIST.md` for comprehensive verification:

```bash
cat QA_TESTING_CHECKLIST.md
```

---

## What Gets Tested

### ✅ Booking Flow (7 Steps)

1. Service selection menu
2. Time selection with natural language
3. Address confirmation
4. Order summary
5. Order creation
6. Payment link generation
7. Zula branding verification

### ✅ Operator Dashboard

- Dashboard home with metrics
- Orders management page
- Drivers management page
- Customers CRM page
- Real-time updates (60s refresh)
- Status updates
- Driver assignment

### ✅ Customer Portal

- Login authentication
- Orders dashboard
- Order tracking with progress
- Driver information
- Order rating
- Quick reorder

### ✅ Payment Flow

- Order status updates
- Payment success webhook
- WhatsApp confirmation with Zula branding
- Rating prompt in message
- Business signup CTA in message

### ✅ Mobile Responsiveness

- 375px, 768px, 1200px breakpoints
- Touch-friendly buttons
- Readable text sizes

### ✅ Zula Branding

- All WhatsApp messages
- Booking landing page
- Operator dashboard
- Customer portal
- Consistent green color scheme
- "zula.co.za" URL in messages

---

## Common Issues & Fixes

**Port already in use:**

```bash
lsof -ti:3001 | xargs kill -9
lsof -ti:3000 | xargs kill -9
```

**Database not connecting:**

```bash
cd backend
npx prisma migrate dev
npx prisma generate
```

**Dependencies not installed:**

```bash
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

**Test script not found:**

```bash
# Make sure you're in correct directory
cd backend
node test-data-for-qa.js      # Generate test data
node test-booking-flow.js      # Run booking test
```

---

## Expected Test Results

### Booking Flow Test Output

```
✅ Services fetched: 4 services available
✅ Service selection menu sent to customer
✅ Time selection prompt sent
✅ Address confirmation request sent
✅ Order confirmation request sent
✅ Order created and payment link sent
✅ Booking status retrieved
✅ Payment success webhook processed
```

### Test Data Generation Output

```
✅ Operator created: Fresh Clean Laundry Owner
✅ 4 services created
✅ 3 drivers created
✅ Created 4 customers with 12 past orders
✅ 5 pending/in-progress orders created
```

---

## Success Criteria

All tests pass when you see:

- ✅ All 7 booking flow steps complete
- ✅ No TypeScript errors
- ✅ No console errors
- ✅ Orders appear in dashboard
- ✅ Customer portal loads correctly
- ✅ Zula branding in all messages
- ✅ Payment flow works end-to-end

---

## Documentation Files

**For Complete Testing Guide:**

```bash
cat TESTING_GUIDE_COMPLETE.md
```

**For QA Checklist:**

```bash
cat QA_TESTING_CHECKLIST.md
```

**For MVP Status:**

```bash
cat MVP_LAUNCH_READY.md
```

---

## Ready to Launch? 🚀

When all tests pass:

1. ✅ MVP is 100% complete
2. ✅ Ready for production deployment
3. ✅ Can handle live customers
4. ✅ All features tested and verified

**Estimated time to launch:** 1-2 days (for environment setup + final verification)
