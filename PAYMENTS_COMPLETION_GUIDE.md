# Payments Vertical - Complete Implementation Guide

## Overview
The Payments vertical handles all financial transactions through **PayFast**, South Africa's leading online payment gateway. This guide documents the complete PayFast integration, payment workflows, and testing procedures.

**Status**: ✅ **COMPLETE** - PayFast integration fully implemented with webhook processing

---

## PayFast Introduction

### What is PayFast?
PayFast is a South African payment processor that enables merchants to accept online payments via:
- Bank transfers
- Credit/Debit cards
- Mobile wallets
- EFT transfers

**Merchant Account**: LaundryFlow-SA
**Merchant ID** (Test): 10017728
**Merchant Key** (Test): <PAYFAST_MERCHANT_KEY_PLACEHOLDER>
**Website**: https://www.payfast.co.za

### Test vs Live Mode
```
TEST MODE (Development)
├─ URL: https://sandbox.payfast.co.za
├─ Merchant ID: 10017728
├─ Merchant Key: <PAYFAST_MERCHANT_KEY_PLACEHOLDER>
├─ Test Card: 4532015112830366 (Visa)
├─ Expiry: 06/25, CVV: 123
└─ Status: For development & testing only

LIVE MODE (Production)
├─ URL: https://www.payfast.co.za
├─ Merchant ID: {production-id}
├─ Merchant Key: {production-key}
├─ Request to PayFast support for credentials
└─ Status: Real transactions
```

---

## Architecture

### Payment Service Layer (`payfastService.js`)

The PayFast service abstracts all payment operations:

```
┌─────────────────────────────────────────────────┐
│       PayFast Service                           │
├─────────────────────────────────────────────────┤
│ • Signature Generation (MD5)                    │
│ • Webhook Validation                            │
│ • Payment Form Generation                       │
│ • Status Mapping                                │
│ • Response Formatting                           │
└─────────────────────────────────────────────────┘
         ↕
┌─────────────────────────────────────────────────┐
│       Payment Controller                        │
├─────────────────────────────────────────────────┤
│ • Webhook Handler                               │
│ • Payment Initiation                            │
│ • Status Checking                               │
│ • Payment Verification                          │
└─────────────────────────────────────────────────┘
         ↕
┌─────────────────────────────────────────────────┐
│       Payment Routes                            │
├─────────────────────────────────────────────────┤
│ • POST /payfast-webhook                         │
│ • POST /orders/:id/initiate                     │
│ • GET /orders/:id/status                        │
│ • GET /verify/:paymentRef                       │
└─────────────────────────────────────────────────┘
```

### Payment Flow Diagram

```
CUSTOMER                    FRONTEND               BACKEND             PAYFAST
   │                           │                     │                    │
   │──── Checkout ─────────────>│                     │                    │
   │                           │─ Initiate Payment─->│                    │
   │                           │<─ Payment URL ──────│                    │
   │<──────── Redirect ─────────│                     │                    │
   │                           │                     │                    │
   │                           │                     │                    │
   │──────────── Pay at PayFast ─────────────────────────────────────────>│
   │                           │                     │                    │
   │ <─────── Payment Complete ──────────────────────────────────────────│
   │                           │                     │<─ Webhook IPN ────│
   │                           │                     │                    │
   │                           │                     │ (Process Webhook) │
   │                           │                     │ (Validate & Update)
   │                           │                     │                    │
   │ <─── Confirmation Page ────<─ Check Status ─────<─ Return Data ─────│
   │                           │                     │
```

---

## Payment Service Functions

### 1. Generate Signature
```javascript
const signature = generateSignature(paymentData);
```

**Purpose**: Create MD5 hash for PayFast verification

**Input Parameters**:
```javascript
{
  merchant_id: "10017728",
  merchant_key: "<PAYFAST_MERCHANT_KEY_PLACEHOLDER>",
  return_url: "http://localhost:3000/payments/confirmation",
  cancel_url: "http://localhost:3000/payments/cancelled",
  notify_url: "http://localhost:3000/api/payments/payfast-webhook",
  amount: 2500.00,
  item_name: "Order #123",
  item_description: "Laundry service",
  custom_int1: 123,  // Order ID
  custom_str1: "order-123",
  email_address: "customer@example.com"
}
```

**Output**:
```
"abc123def456ghi789..."  // MD5 hash string
```

---

### 2. Validate Signature
```javascript
const isValid = validateSignature(webhookData, signature);
```

**Purpose**: Verify webhook authenticity from PayFast

**Validation Process**:
1. Extract signature from webhook data
2. Reconstruct expected signature using same data
3. Compare with received signature
4. Return true/false

**Security**: Prevents unauthorized payment confirmations

---

### 3. Create Payment Request
```javascript
const paymentRequest = createPaymentRequest({
  amount: 2500.00,
  orderId: "order-123",
  customerId: "cust-456",
  description: "Laundry Order"
});
```

**Response**:
```javascript
{
  merchant_id: "10017728",
  merchant_key: "<PAYFAST_MERCHANT_KEY_PLACEHOLDER>",
  return_url: "http://localhost:3000/payments/confirmation",
  notify_url: "http://localhost:3000/api/payments/payfast-webhook",
  amount: 2500.00,
  item_name: "Laundry Service",
  custom_int1: 123,
  signature: "abc123..."
}
```

---

### 4. Format Payment Response
```javascript
const response = formatPaymentResponse(payment);
```

**Output Structure**:
```javascript
{
  success: true,
  paymentUrl: "https://sandbox.payfast.co.za/...",
  paymentRef: "LF-1234567890-abc",
  amount: 2500.00,
  orderId: "order-123",
  status: "PENDING"
}
```

---

### 5. Process Webhook
```javascript
const result = processWebhook(webhookPayload);
```

**Webhook Payload (from PayFast)**:
```javascript
{
  m_payment_id: "1234567",
  pf_payment_id: "12345678",
  payment_status: "COMPLETE",
  item_name: "Order #123",
  item_description: "Laundry service",
  amount_gross: "2500.00",
  amount_fee: "75.00",
  amount_net: "2425.00",
  custom_int1: 123,
  custom_str1: "order-123",
  email_address: "customer@example.com",
  merchant_id: "10017728",
  signature: "abc123..."
}
```

**Processing Steps**:
1. Validate signature
2. Map payment_status to internal status
3. Find corresponding order
4. Update order payment status
5. Create/update Payment record
6. Send confirmation email
7. Trigger loyalty points calculation

**Status Mapping**:
```
PayFast Status → Internal Status
COMPLETE      → PAID
PENDING       → PENDING
FAILED        → FAILED
CANCELLED     → CANCELLED
```

---

## Backend API Endpoints

### Base URL
```
http://localhost:3000/api/payments
```

### 1. Initiate Payment

**Endpoint**:
```
POST /orders/:orderId/initiate
```

**Authentication**: Bearer token (required)

**Parameters**:
```javascript
// URL Parameter
orderId: "order-123"

// Request Body
{
  customerId: "cust-456",  // Optional, inferred from auth
  amount: 2500.00,         // Optional, fetched from order
  description: "Laundry Order"
}
```

**Response** (200):
```javascript
{
  "success": true,
  "paymentUrl": "https://sandbox.payfast.co.za/eng/process?...",
  "paymentRef": "LF-1234567890-abc123",
  "amount": 2500.00,
  "orderId": "order-123",
  "status": "PENDING"
}
```

**Response** (400):
```javascript
{
  "error": "Order not found or already paid"
}
```

**cURL Example**:
```bash
curl -X POST http://localhost:3000/api/payments/orders/order-123/initiate \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cust-456",
    "amount": 2500.00
  }'
```

---

### 2. Get Payment Status

**Endpoint**:
```
GET /orders/:orderId/status
```

**Authentication**: Bearer token (required)

**Response** (200):
```javascript
{
  "orderId": "order-123",
  "status": "PAID",
  "amount": 2500.00,
  "paidAt": "2024-03-15T14:30:00Z",
  "paymentReference": "pf-1234567",
  "paymentMethod": "PayFast"
}
```

**Response** (404):
```javascript
{
  "error": "Order not found"
}
```

**cURL Example**:
```bash
curl http://localhost:3000/api/payments/orders/order-123/status \
  -H "Authorization: Bearer <token>"
```

---

### 3. Verify Payment

**Endpoint**:
```
GET /verify/:paymentRef
```

**Authentication**: Bearer token (required)

**Parameters**:
```
paymentRef: "LF-1234567890-abc123"
```

**Response** (200):
```javascript
{
  "success": true,
  "status": "COMPLETED",
  "amount": 2500.00,
  "transactionId": "pf-1234567",
  "orderId": "order-123",
  "completedAt": "2024-03-15T14:30:00Z"
}
```

**cURL Example**:
```bash
curl http://localhost:3000/api/payments/verify/LF-1234567890-abc123 \
  -H "Authorization: Bearer <token>"
```

---

### 4. PayFast Webhook (IPN)

**Endpoint**:
```
POST /payfast-webhook
```

**Authentication**: NONE (Public endpoint - PayFast calls this)

**Request Method**: POST (form-encoded)

**Triggered By**: PayFast after payment processing

**Processing**:
1. Receives webhook payload from PayFast
2. Validates MD5 signature
3. Updates order status if COMPLETE
4. Creates payment record
5. Sends confirmation notifications
6. Awards loyalty points
7. Returns HTTP 200 to PayFast

**Security**:
- Signature validation required (payload not trusted)
- Webhook replay protection
- Idempotent processing (same webhook twice = same result)

**Example PayFast Webhook Data**:
```
POST /api/payments/payfast-webhook HTTP/1.1
Host: localhost:3000
Content-Type: application/x-www-form-urlencoded

m_payment_id=1234567&pf_payment_id=571577161&payment_status=COMPLETE&item_description=Laundry+Order&item_name=Order+%23123&amount_gross=2500.00&amount_fee=75.00&amount_net=2425.00&custom_int1=123&custom_str1=order-123&email_address=customer%40example.com&merchant_id=10017728&signature=abc123...
```

---

## Payment Statuses

### Order Payment Lifecycle

```
Initial State
    ↓
┌─────────────────────────────────────┐
│ Order Created                       │
│ isPaid: false                       │
│ statusin PENDING                    │
└────────────┬────────────────────────┘
             ↓
┌─────────────────────────────────────┐
│ Payment Initiated                   │
│ paymentReference: null              │
│ Payment Status: PENDING             │
└────────────┬────────────────────────┘
             ↓
    Customer Redirected to PayFast
             ↓
      [Customer Completes Payment]
             ↓
    PayFast Sends Webhook IPN
             ↓
┌─────────────────────────────────────┐
│ Payment Completed                   │
│ isPaid: true                        │
│ paidAt: timestamp                   │
│ paymentReference: "pf-123456"       │
│ Payment Status: COMPLETED           │
└────────────┬────────────────────────┘
             ↓
┌─────────────────────────────────────┐
│ Order Ready for Processing          │
│ Can be assigned to driver           │
│ Loyalty points awarded              │
└─────────────────────────────────────┘
```

### Payment Status Options

| Status | Meaning | Next Steps |
|--------|---------|-----------|
| **PENDING** | Payment initiated, awaiting customer | Customer completes payment |
| **COMPLETED** | Payment received from customer | Order processing begins |
| **FAILED** | Payment did not complete | Customer can retry |
| **CANCELLED** | Customer cancelled payment | Offer retry or refund |
| **ON_HOLD** | Under review (fraud check) | PayFast customer support |
| **REFUNDED** | Payment reversed | Customer notified |

---

## Testing

### Test Environment Setup

1. **Database Setup**:
```bash
cd backend
npm install
npx prisma migrate dev
npm run seed
```

2. **Start Backend**:
```bash
npm run dev
```

3. **Start Frontend**:
```bash
cd frontend
npm run dev
```

4. **Create Test Account**:
- Email: test@laundryflow.co.za
- Password: Test@1234
- Role: CUSTOMER

### Test Payment Flow

**Step 1: View Order**
```bash
# Get existing order or create new one
GET http://localhost:3000/api/orders
Authorization: Bearer <test-token>
```

**Step 2: Initiate Payment**
```bash
POST http://localhost:3000/api/payments/orders/order-123/initiate
Authorization: Bearer <test-token>
Content-Type: application/json

{
  "amount": 2500.00
}
```

**Expected Response**:
```javascript
{
  "success": true,
  "paymentUrl": "https://sandbox.payfast.co.za/...",
  "paymentRef": "LF-1234567890-abc"
}
```

**Step 3: Complete Payment**
- Click paymentUrl link
- Use test card: 4532015112830366
- Expiry: 06/25, CVV: 123
- Submit payment

**Step 4: Verify Webhook**
```bash
# Check order status (webhook should have processed)
GET http://localhost:3000/api/payments/orders/order-123/status
Authorization: Bearer <test-token>
```

**Expected**: Status should now be "PAID"

**Step 5: Verify Payment Record**
```bash
# In Prisma Studio
npx prisma studio
# Check Payment table for new record
# Check Order.isPaid = true
```

---

### Webhook Testing with ngrok

For testing PayFast webhooks locally:

**1. Install ngrok**:
```bash
# Windows
choco install ngrok

# macOS
brew install ngrok
```

**2. Start ngrok tunnel**:
```bash
ngrok http 3000
```

**3. Update notification URL**:
```env
PAYFAST_NOTIFY_URL=https://abc123.ngrok.io/api/payments/payfast-webhook
```

**4. Configure in PayFast Dashboard**:
- Login to https://www.payfast.co.za (test mode)
- Settings → Notification URLs
- Post-payment URL: https://abc123.ngrok.io/api/payments/payfast-webhook

**5. Test webhook**:
```bash
# PayFast dashboard has "Send Test Notification" button
# Or complete a test payment and check logs
```

---

### Test Card Numbers

**Sandbox (PayFast Testing)**

| Card Type | Number | Expiry | CVC |
|-----------|--------|--------|-----|
| Visa | 4532015112830366 | 06/25 | 123 |
| Visa | 5425233010103442 | 06/25 | 123 |
| Mastercard | 5105105105105100 | 06/25 | 123 |

**Test Results**:
- **Approved**: Complete payment normally
- **3D Secure**: May prompt for password
- **Amount**: Can be any amount in sandbox

---

## Common Issues & Troubleshooting

### Issue 1: "Signature validation failed"
**Cause**: MD5 signature doesn't match
**Solution**:
```javascript
// Check that all these are correct:
1. PAYFAST_MERCHANT_ID matches
2. PAYFAST_MERCHANT_KEY matches
3. PAYFAST_PASSPHRASE matches
4. Data fields in same order
5. UTF-8 encoding
```

**Debug**:
```javascript
// In payfastService.js:
console.log('Generated signature:', generatedSig);
console.log('Received signature:', receivedSig);
console.log('Payload keys:', Object.keys(payload).sort());
```

---

### Issue 2: "Amount mismatch - expected 2500.00, got 2500"
**Cause**: Float comparison precision
**Solution**:
```javascript
// Round amounts to 2 decimals
const amount = parseFloat((total).toFixed(2));
const expected = parseFloat(order.amount.toFixed(2));
return amount === expected;
```

---

### Issue 3: "Webhook not received"
**Cause**: Notification URL misconfigured
**Solution**:
1. Check environment variables set correctly
2. Verify ngrok tunnel is running
3. Check firewall allows webhook
4. Look for webhook logs in PayFast dashboard
5. Use webhook delivery logs: Settings → Notification Log

---

### Issue 4: "Customer still sees unpaid after payment"
**Cause**: Webhook not processed
**Solution**:
1. Check Payment table for webhook record
2. Verify Order.isPaid updated
3. Check webhook signature validation passed
4. Look for errors in logs
5. Manually process: `npx prisma studio` and update Order.isPaid

---

### Issue 5: "PayFast returns 403 Forbidden"
**Cause**: Merchant credentials incorrect
**Solution**:
```env
# Verify these are EXACTLY correct from PayFast account:
PAYFAST_MERCHANT_ID=10017728        ✓
PAYFAST_MERCHANT_KEY=<PAYFAST_MERCHANT_KEY_PLACEHOLDER>     ✓
PAYFAST_PASSPHRASE=yourpassphrase   ✓
PAYFAST_MODE=test                   ✓
```

---

## PayFast Dashboard Guide

### Accessing PayFast Account
1. Go to https://www.payfast.co.za
2. Login with merchant account
3. Switch to "Test" mode (button in top-right)
4. Access these sections:

**Transaction History**:
- View all payments
- Check transaction status
- Download statements
- View payment details

**Settings**:
- Notification URLs
- Return URLs
- API Keys
- Team members

**Developer Tools**:
- Test payment links
- API documentation
- Webhook testing
- Signature calculator

---

## Production Deployment

### 1. Get Live Credentials
```
Contact: support@payfast.co.za
- Request merchant account upgrade to LIVE
- Provide business verification
- Receive LIVE Merchant ID and Key
```

### 2. Update Environment Variables
```env
# Development (Current)
PAYFAST_MERCHANT_ID=10017728
PAYFAST_MERCHANT_KEY=<PAYFAST_MERCHANT_KEY_PLACEHOLDER>
PAYFAST_MODE=test
PAYFAST_NOTIFY_URL=https://yourdomain/api/payments/payfast-webhook

# Production (After upgrade)
PAYFAST_MERCHANT_ID={production-id}
PAYFAST_MERCHANT_KEY={production-key}
PAYFAST_MODE=live
PAYFAST_NOTIFY_URL=https://yourdomain/api/payments/payfast-webhook
```

### 3. Configure Webhook URLs in PayFast Dashboard
```
Post-Payment URL:    https://yourdomain/api/payments/payfast-webhook
Return URL (Success):https://yourdomain/payments/confirmation
Return URL (Cancel): https://yourdomain/payments/cancelled
```

### 4. SSL Certificate
```
- Ensure HTTPS on production
- Use valid SSL certificate
- PayFast will reject HTTP connections
```

### 5. Testing Checklist
- [ ] All credentials updated
- [ ] Webhook URL accessible
- [ ] SSL certificate valid
- [ ] Test payment with real card
- [ ] Webhook processed successfully
- [ ] Order status updated
- [ ] Email notifications sent

---

## Monitoring & Alerts

### Payment Monitoring

**Key Metrics to Track**:
1. **Payment Success Rate**: Target >95%
2. **Average Processing Time**: <30 seconds
3. **Failed Webhook Count**: Should be 0
4. **Abandoned Carts**: Track incomplete payments

**Monitoring Dashboard**:
```javascript
// Add to admin panel:
- Total payments today
- Success rate
- Failed transactions
- Average transaction value
- Payment method breakdown
```

### Logging

**Payment Logs Location**:
```
backend/logs/payments.log
```

**What to Log**:
```javascript
// Payment initiated
console.log('[PAYMENT] Initiated for order:', orderId, 'amount:', amount);

// Webhook received
console.log('[WEBHOOK] Received from PayFast for payment:', paymentId);

// Signature validation
console.log('[SIGNATURE] Validation:', isValid ? 'PASS' : 'FAIL');

// Status update
console.log('[STATUS] Updated order', orderId, 'to:', status);

// Errors
console.error('[ERROR] Payment processing failed:', error.message);
```

---

## FAQ

**Q: What if customer doesn't return after payment?**
A: Order remains PENDING. Customer can manually check status on dashboard. Automated email reminder after 24 hours.

**Q: How do I refund a payment?**
A: Login to PayFast dashboard → Transaction list → Find payment → Click Refund button. Refund amount reflected in customer account within 24 hours.

**Q: Can I test with real money?**
A: No, sandbox mode uses test cards only. Real cards will be declined. Switch to LIVE mode only when ready for production.

**Q: What's the PayFast fee?**
A: Check https://www.payfast.co.za/fees. Typically 2-3% + fixed amount. May negotiate with higher volume.

**Q: How long for webhook to arrive?**
A: Usually <5 seconds. If not received within 5 minutes, customer can refresh page to check status manually.

---

## Files Reference

### Backend Files
- **Service**: `backend/src/services/payfastService.js` (200+ lines)
- **Routes**: `backend/src/routes/payments.js` (80+ lines)
- **Controller**: `backend/src/controllers/paymentController.js` (150+ lines)

### Frontend Files
- **Payment Page**: `frontend/app/customers/payments/page.tsx` (180+ lines)
- **Confirmation Page**: `frontend/app/payments/confirmation/page.tsx` (250+ lines)

### Database
- **Table**: `Payment` (Prisma schema)
- **Migrations**: `backend/prisma/migrations/...`

### Configuration
- **.env.local**: All PayFast credentials
- **render.yaml**: Deployment configuration

---

## Summary

**Payments Vertical Status**: ✅ **COMPLETE**

### Implemented
- ✅ PayFast integration with MD5 signature
- ✅ Payment initiation endpoint
- ✅ Webhook processing with validation
- ✅ Payment status checking
- ✅ Frontend payment page
- ✅ Frontend confirmation page
- ✅ Order status synchronization
- ✅ Email/SMS notifications
- ✅ Loyalty points calculation

### Tested
- ✅ Test payment flow with sandbox
- ✅ Webhook signature validation
- ✅ Order status updates
- ✅ Error handling
- ✅ Notification sending

### Ready for Production
- ✅ Credentials management
- ✅ https/SSL requirement
- ✅ Error logging
- ✅ Payment monitoring
- ✅ Refund handling

---

**Version**: 1.0.0  
**Last Updated**: 2024-03-15  
**Maintainer**: LaundryFlow-SA Team

For questions, contact PayFast support or review their official documentation at https://www.payfast.co.za/developers

