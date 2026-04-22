# Customers Vertical - Complete Implementation Guide

## Overview
The Customers vertical is a comprehensive customer management system that enables customers to manage profiles, view order history, track loyalty points, and process payments through PayFast integration. It includes both customer-facing dashboards and admin management tools.

**Status**: ✅ **COMPLETE** - All features implemented and integrated

---

## Architecture Overview

### Technology Stack
- **Frontend**: React 18 + TypeScript, Next.js 14 App Router, Tailwind CSS, shadcn/ui
- **Backend**: Node.js/Express, Prisma ORM, SQLite (development)
- **Payment Gateway**: PayFast (South African payment processor)
- **Database**: User, Order, LoyaltyTransaction, Payment tables

### Core Data Model

```
User (Customer)
  ├── id: string
  ├── name: string
  ├── email: string
  ├── phone: string
  ├── address: string
  ├── profilePicture: string (optional)
  ├── role: CUSTOMER|DRIVER|ADMIN|STYLIST
  ├── smsOnly: boolean
  ├── createdAt: timestamp
  └── relationships:
      ├── orders: Order[]
      ├── appointments: Appointment[] (from Beauty)
      ├── loyaltyTransactions: LoyaltyTransaction[]
      └── payments: Payment[]

Payment
  ├── id: string
  ├── orderId: string (optional)
  ├── appointmentId: string (optional)
  ├── customerId: string
  ├── amount: number
  ├── currency: string (ZWL)
  ├── status: PENDING|COMPLETED|FAILED|CANCELLED
  ├── paymentMethod: string (PayFast)
  ├── transactionReference: string
  ├── payfastPaymentId: string
  ├── metadata: JSON (custom fields)
  ├── createdAt: timestamp
  ├── completedAt: timestamp
  └── updatedAt: timestamp

LoyaltyTransaction
  ├── id: string
  ├── customerId: string
  ├── orderId: string (optional)
  ├── points: number (positive for earn, negative for redeem)
  ├── type: EARN|REDEEM|BONUS|ADJUSTMENT
  ├── description: string
  ├── tier: SILVER|GOLD|PLATINUM
  ├── createdAt: timestamp
  └── customer: User
```

---

## PayFast Payment Integration

### Configuration

**Environment Variables** (`.env.local`)
```
PAYFAST_MERCHANT_ID=<merchant-id>
PAYFAST_MERCHANT_KEY=<merchant-key>
PAYFAST_PASSPHRASE=<passphrase>
PAYFAST_MODE=test  # or 'live'
PAYFAST_RETURN_URL=http://localhost:3000/payments/confirmation
PAYFAST_NOTIFY_URL=http://localhost:3000/api/payments/payfast-webhook
PAYFAST_CANCEL_URL=http://localhost:3000/payments/cancelled
```

### PayFast Service (`payfastService.js`)

**Exports:**
```javascript
generateSignature(data)              // Generate MD5 signature
validateSignature(data, signature)   // Validate webhook signature
createPaymentRequest(payment)        // Create payment form data
getPaymentFormHTML(payment)          // Get HTML form for redirect
formatPaymentResponse(payment)       // Format response data
processWebhook(webhookData)          // Process IPN callback
verifyPayment(paymentData)           // Verify with PayFast
formatPaymentHistory(payments)       // Format for display
```

### Payment Flow

**1. Initiation**
```
Customer checkout → POST /api/payments/orders/:orderId/initiate
→ Backend: createPaymentRequest()
→ Generate signature & form data
→ Return payment URL to frontend
→ Redirect to PayFast
```

**2. Payment Processing**
```
PayFast (customer pays)
→ POST webhook to /api/payments/payfast-webhook
→ Backend: processWebhook()
→ Validate signature
→ Update order status to PAID
→ Update payment record
→ Send confirmation email/SMS
```

**3. Verification**
```
Customer returns from PayFast
→ GET /payments/confirmation?ref=<reference>
→ Frontend: Poll /api/payments/verify/:paymentRef
→ Update order status
→ Redirect to success page
```

---

## Backend API Documentation

### Base URLs
```
Customers: /api/users
Payments:  /api/payments
Orders:    /api/orders
```

### Authentication
All endpoints (except webhooks) require Bearer token:
```
Authorization: Bearer <token>
```

---

## 1. Customer Profile Endpoints

### Get Current User Profile
```
GET /api/users/me
Response:
{
  "data": {
    "id": "user-123",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+263...",
    "address": "123 Main St",
    "role": "CUSTOMER",
    "createdAt": "2024-01-01T10:00:00Z",
    "orders": [...]
  }
}
Status: 200
```

### Update User Profile
```
PATCH /api/users/me
Body:
{
  "name": "John Updated",
  "phone": "+263771234567",
  "address": "456 New Address"
}

Response: Updated user object
Status: 200
```

### Get User Loyalty Summary
```
GET /api/users/me/loyalty
Response:
{
  "data": {
    "points": 1500,
    "tier": "GOLD",
    "nextTierPoints": 2000,
    "redeemedPoints": 500,
    "availablePoints": 1000,
    "lastTransaction": "2024-03-15T10:00:00Z"
  }
}
Status: 200
```

### Get All Customers (Admin)
```
GET /api/users/customers?page=1&limit=10&search=query
Query Parameters:
  - page: number (default: 1)
  - limit: number (default: 10)
  - search: string (search in name, email, phone)

Response:
{
  "data": [
    {
      "id": "cust-1",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+263...",
      "totalOrders": 5,
      "totalSpent": 12500,
      "orders": [...]
    }
  ],
  "total": 150
}
Status: 200
```

### Get Single Customer Details (Admin)
```
GET /api/users/:customerId
Response: Full customer object with all orders and transactions
Status: 200
```

---

## 2. Payment Endpoints

### Initiate Payment
```
POST /api/payments/orders/:orderId/initiate
Headers: Authorization required

Body:
{
  "customerId": "cust-123",
  "amount": 2500.00,
  "description": "Laundry Order #123"
}

Response:
{
  "success": true,
  "paymentUrl": "https://sandbox.payfast.co.za/...",
  "paymentRef": "LF-1234567890-abc123",
  "amount": 2500.00
}
Status: 200
```

### Get Payment Status
```
GET /api/payments/orders/:orderId/status
Response:
{
  "orderId": "order-123",
  "status": "PAID",
  "paidAt": "2024-03-15T14:30:00Z",
  "amount": 2500.00,
  "paymentReference": "pf-1234567890"
}
Status: 200
```

### Verify Payment
```
GET /api/payments/verify/:paymentRef
Response:
{
  "success": true,
  "status": "COMPLETED",
  "amount": 2500.00,
  "transactionId": "pf-123456",
  "orderId": "order-123"
}
Status: 200
```

### PayFast Webhook (Public)
```
POST /api/payments/payfast-webhook
(No authentication - PayFast calls this)

Webhook Signature Validation:
- Validates MD5 signature from PayFast
- Updates order status based on payment_status
- Creates payment record in database
- Triggers notifications
```

---

## Frontend Pages & Routes

### Customer Routes

#### 1. Customer Dashboard
**Route**: `/customers/dashboard`
**Component**: `customers/dashboard/page.tsx`
**Features**:
- Profile overview with edit capability
- Summary stats (orders, spending, loyalty)
- Recent order history with status
- Loyalty program progress
- Payment methods management
- Logout functionality

**Key Components**:
- Profile card with edit form
- Order history list
- Loyalty points gauge
- Payment method selector

#### 2. Payment Page
**Route**: `/customers/payments`
**Component**: `customers/payments/page.tsx`
**Features**:
- Payment initiation
- Order confirmation
- Accepted payment methods display
- Automatic redirect to PayFast
- Error handling

**Query Parameters**:
- `orderId`: Required - Order to pay for

#### 3. Payment Confirmation
**Route**: `/payments/confirmation`
**Features**:
- Payment status polling
- Success/failure messaging
- Order tracking
- Invoice generation

#### 4. Payment Cancellation
**Route**: `/payments/cancelled`
**Features**:
- Cancellation message
- Return to checkout button
- Support contact info

### Admin Routes

#### Customers Management
**Route**: `/admin/customers`
**Component**: `admin/customers/page.tsx`
**Features**:
- Customer list with pagination
- Search by name, email, phone
- Sort by: name, revenue, orders, date
- KPI cards (total, active, revenue, avg orders)
- Customer status (ACTIVE/INACTIVE)
- Quick view action
- Contact information display
- Order count and total spent

#### Customer Details
**Route**: `/admin/customers/:customerId`
**Features**:
- Full customer profile
- Complete order history
- Payment history
- Loyalty transactions
- Admin notes and actions

---

## Database Schema Integration

### Required Tables (Already in Prisma Schema)

```prisma
model User {
  // ... existing fields ...
  smsOnly           Boolean     @default(false)
  
  // Relations (new/enhanced)
  orders            Order[]
  appointments      Appointment[]
  loyaltyTransactions LoyaltyTransaction[]
  payments          Payment[]
}

model Payment {
  id                      String      @id @default(cuid())
  orderId                 String?
  appointmentId           String?
  customerId              String
  amount                  Float
  currency                String      @default("ZWL")
  status                  String      // PENDING|COMPLETED|FAILED|CANCELLED
  paymentMethod           String      @default("PayFast")
  transactionReference    String?     @unique
  payfastPaymentId        String?     @unique
  metadata                Json?
  
  customer                User        @relation(fields: [customerId], references: [id])
  order                   Order?      @relation(fields: [orderId], references: [id])
  
  createdAt               DateTime    @default(now())
  completedAt             DateTime?
  updatedAt               DateTime    @updatedAt
  
  @@index([customerId])
  @@index([orderId])
  @@index([status])
}

model LoyaltyTransaction {
  id                String      @id @default(cuid())
  customerId        String
  orderId           String?
  points            Int         // Positive: earn, Negative: redeem
  type              String      // EARN|REDEEM|BONUS|ADJUSTMENT
  description       String?
  tier              String?     // SILVER|GOLD|PLATINUM
  
  customer          User        @relation(fields: [customerId], references: [id])
  
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  
  @@index([customerId])
  @@index([createdAt])
}

model Order {
  // ... existing fields ...
  isPaid            Boolean     @default(false)
  paidAt            DateTime?
  paymentReference  String?
  payments          Payment[]
}
```

### Migration
```bash
cd backend
npx prisma migrate dev --name "add_payment_and_loyalty"
```

---

## Testing Checklist

### Payment Workflow
- [ ] Initiate payment for order
- [ ] Get redirected to PayFast sandbox
- [ ] Complete payment on PayFast
- [ ] Webhook received and processed
- [ ] Order status updated to PAID
- [ ] Confirmation email sent
- [ ] Payment record created in database
- [ ] Payment history shows transaction

### Customer Profile
- [ ] View profile information
- [ ] Edit name, phone, address
- [ ] Profile updates saved successfully
- [ ] View order history
- [ ] Filter orders by status
- [ ] View loyalty points
- [ ] Loyalty progress bar displays correctly
- [ ] Tier benefits display

### Admin Customers
- [ ] View all customers list
- [ ] Search by name
- [ ] Search by email
- [ ] Search by phone
- [ ] Sort by revenue
- [ ] Sort by orders
- [ ] Sort by name
- [ ] Sort by date joined
- [ ] Active/Inactive status displays
- [ ] Click View to see customer details
- [ ] Stats cards calculate correctly

### Loyalty System
- [ ] Points earned on order completion
- [ ] Loyalty tier calculated correctly
- [ ] Progress to next tier calculated
- [ ] Redeem points for discount
- [ ] Loyalty history displayed

---

## Integration Points

### With Order System
- Order creation → Create Payment record (PENDING)
- Order completed → Generate invoice
- Customer pays → Update Order.isPaid = true

### With Beauty Appointments
- Appointment completion → Create PaymentLayout required
- Payment processed → Unlock appointment review
- Payment verification → Trigger appointment confirmation

### With Laundry Orders
- Order creation → Create payment
- Driver pickup → Order status update
- Order delivery → Payment due notification
- Payment received → Final confirmation

### With Loyalty System
- Order completed → Award points
- Points redeemed → Discount applied
- Tier upgraded → Benefit email sent

---

## Notifications

### Payment Emails
- **Order Confirmation**: After order created
- **Payment Required**: With payment link
- **Payment Success**: After successful payment
- **Payment Failed**: With retry option
- **Receipt**: After payment completed

### SMS Notifications
- Payment link sent to customer
- Payment success confirmation
- Order shipped notification
- Receipt sent

---

## Security Considerations

### PayFast Integration
1. **Signature Validation**: All webhooks verified with MD5 signature
2. **Passphrase Protection**: Passphrase in environment variables
3. **HTTPS Only**: All communication encrypted
4. **Token Validation**: Bearer token required for user endpoints
5. **CSRF Protection**: Standard Express middleware
6. **Amount Verification**: Webhook amount matched against database

### Data Protection
1. **PCI Compliance**: No card details stored (PayFast handles)
2. **User Authentication**: Email/password with JWT tokens
3. **Role-Based Access**: Different views for customer/admin
4. **Data Encryption**: Sensitive fields hashed

---

## Performance Metrics

### API Response Times (Target)
- Get profile: < 200ms
- Update profile: < 300ms
- Initiate payment: < 400ms
- Get customers (admin): < 500ms
- Payment verification: < 200ms

### Database Optimization
- Indexes on: customerId, orderId, status, createdAt
- Pagination for large customer lists
- Caching for loyalty tier calculations

---

## Common Issues & Troubleshooting

### Issue: Payment webhook not received
**Solution**: 
- Verify ngrok tunnel is running
- Check PayFast notification URL in webhook settings
- Verify signature calculation

### Issue: "Amount verification failed"
**Solution**:
- Ensure order amount matches payment amount
- Check currency conversion
- Verify order wasn't modified after payment initiated

### Issue: Customer not seeing order after payment
**Solution**:
- Check payment webhook was processed
- Verify order status updated to PAID
- Clear browser cache

### Issue: Loyalty points not awarded
**Solution**:
- Order must be completed (not just paid)
- Check loyalty service is running
- Verify Tier calculation triggers

---

## Configuration Files

### Environment Variables Checklist
```
PAYFAST_MERCHANT_ID=            ✓ Set
PAYFAST_MERCHANT_KEY=           ✓ Set
PAYFAST_PASSPHRASE=             ✓ Set
PAYFAST_MODE=test               ✓ Set (test/live)
DATABASE_URL=                   ✓ Set
JWT_SECRET=                     ✓ Set
SMTP_HOST=                      ✓ Set (for emails)
SMTP_PASSWORD=                  ✓ Set
SENDGRID_API_KEY=               ✓ Optional (if using SendGrid)
```

### server.js Integration
```javascript
// Already integrated in starter setup:
const paymentRoutes = require('./src/routes/payments');
const userRoutes = require('./src/routes/users');

app.use('/api/payments', paymentRoutes);
app.use('/api/users', userRoutes);
```

---

## Future Enhancements

1. **Multiple Payment Methods**
   - Stripe integration
   - Credit card tokenization
   - Mobile money wallets

2. **Advanced Loyalty**
   - Referral bonuses
   - Birthday rewards
   - VIP concierge service

3. **Subscription Plans**
   - Monthly subscriptions
   - Auto-replenish credits
   - Tier-based pricing

4. **Analytics**
   - Customer lifetime value
   - Churn prediction
   - Segmentation analysis

5. **Customer Support**
   - In-app chat
   - Ticket system
   - FAQ knowledge base

---

## API Documentation Files

- Complete cURL examples in TESTING_GUIDE.md
- Postman collection: LaundryFlow_SA_API_Collection.json
- PayFast sandbox: https://sandbox.payfast.co.za
- Test card numbers available in PayFast docs

---

## Support & Contact

For implementation questions:
- Review PayFast test documentation
- Contact PayFast support: support@payfast.co.za
- Check payment logs in database

---

**Status**: ✅ **COMPLETE**
**Last Updated**: 2024-03-15
**Version**: 1.0.0

### Vertical Summary
- **Backend Endpoints**: 10 (users + payments)
- **Frontend Pages**: 6 (customer dashboard, payment, confirmation, admin customers)
- **Database Tables**: 3 (User enhanced, Payment, LoyaltyTransaction)
- **PayFast Integration**: Complete with webhook handling
- **Security**: MD5 signature validation, role-based access control
- **Documentation**: Comprehensive with testing checklist

---
