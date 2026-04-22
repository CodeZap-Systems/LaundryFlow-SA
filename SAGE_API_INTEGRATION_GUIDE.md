# Sage API Integration - Vertical Implementation Guide

**Document Status:** Complete  
**Date:** March 15, 2026  
**Version:** 2.0

This document provides a comprehensive guide to the Sage accounting API integration across all LaundryFlow-SA verticals. It demonstrates how the generic Sage services are utilized differently by each vertical to handle their unique business requirements.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Generic Sage Services](#generic-sage-services)
3. [Vertical-Specific Implementations](#vertical-specific-implementations)
4. [GL Account Structure](#gl-account-structure)
5. [Inventory Management](#inventory-management)
6. [Financial Reporting](#financial-reporting)
7. [Integration Examples](#integration-examples)

---

## Architecture Overview

### Design Pattern: Generic Services + Vertical Adapters

```
┌─────────────────────────────────────────────────────────────┐
│                   Sage 100 API                              │
└─────────────────────────────────────────────────────────────┘
                            ↑
        ┌───────────────────┼───────────────────┐
        │                   │                   │
┌───────┴─────────┐ ┌───────┴─────────┐ ┌──────┴──────────┐
│  GENERIC LAYER  │ │  GENERIC LAYER  │ │ GENERIC LAYER  │
│  sageClient     │ │  sageInvoices   │ │ sagePayments   │
│  sageContacts   │ │  sageAccounts   │ │ sagePayments   │
└───────┬─────────┘ └───────┬─────────┘ └──────┬──────────┘
        │                   │                   │
┌───────┴────┬──────┬──────┬┴──────┬──────┬────┴──────┐
│            │      │      │       │      │           │
▼            ▼      ▼      ▼       ▼      ▼           ▼
[LAUNDRY]  [BEAUTY] [SERVICE] [WASH] [ESTATE] [REPORTS]
  Sync       Sync      Sync      Sync    Sync       Engine
  Service    Service    Service   Service Service
```

### Key Principles

1. **Single Source of Truth**: Core Sage services (`sageClient`, `sageInvoices`, etc.) are reused across all verticals
2. **Vertical Adapters**: Each vertical has a dedicated sync service (`sageLaundrySync`, `sageBeautySync`, etc.)
3. **Type-Specific GL Accounts**: Each vertical defines its own GL account mappings
4. **Common Tax Treatment**: Standard VAT (15% in South Africa) applied consistently
5. **Flexible Inventory**: Different "inventory items" based on vertical (orders, bookings, vehicles, properties)

---

## Generic Sage Services

### 1. sageClient.js

**Purpose**: Authenticated HTTP client for all Sage API calls  
**Responsibility**: Centralize authentication, error handling, and request/response interceptors

```javascript
// Features:
- Basic Auth header injection
- Company ID injection via X-Company-ID header
- Global error handling
- Request/response logging
```

### 2. sageContactsService.js

**Purpose**: Manage customers and suppliers in Sage  
**Interfaces**:

- `getCustomers(page, limit)` - Fetch customers with pagination
- `createCustomer(data)` - Create new customer
- `updateCustomer(id, updates)` - Update customer details
- `getSuppliers()` - Fetch all suppliers

**Vertical Usage**:

- LaundryFlow: Customers → create invoice
- BeautyFlow: Customers → create booking invoices
- ServiceFlow: Customers + Suppliers (providers)
- WashFlow: Customers only
- EstateFlow: Customers (buyers/renters)

### 3. sageInvoicesService.js

**Purpose**: Create and manage sales invoices  
**Interfaces**:

- `getSalesInvoices(filter)` - Fetch invoices with optional filters
- `getSalesInvoiceById(id)` - Get specific invoice
- `createSalesInvoice(data)` - Create new invoice with line items
- `updateInvoiceStatus(id, status)` - Update invoice status
- `getInvoicePDF(id)` - Export invoice as PDF
- `submitInvoice(id)` - Mark invoice as submitted/ready
- `cancelInvoice(id, reason)` - Cancel invoice

**Key Input**: `createSalesInvoice` expects:

```javascript
{
  customerId: string,              // Sage customer ID
  invoiceDate: YYYY-MM-DD,
  dueDate: YYYY-MM-DD,
  items: [
    {
      description: string,         // Service/product name
      quantity: number,
      price: number,
      glAccount: string            // GL account code
    }
  ],
  taxAmount: number,
  total: number
}
```

### 4. sagePaymentsService.js

**Purpose**: Record and track payments  
**Interfaces**:

- `recordPayment(invoiceId, amount, paymentMethod, reference)` - Record payment
- `getPaymentsByCustomer(customerId)` - Fetch customer payments
- `getPaymentStatus(reference)` - Check payment status

### 5. sageAccountsService.js

**Purpose**: Manage GL accounts and tax codes  
**Interfaces**:

- `getAccounts(filter)` - Fetch GL accounts
- `getAccountById(id)` - Get specific account
- `getTaxTypes()` - Fetch all tax codes
- `getTaxTypeById(id)` - Get specific tax code

**Vertical GL Account Providers**:

- `getLaundryServiceAccounts()` - Returns Laundry GLA accounts
- `getBeautyGLAccounts()` - Returns Beauty GL accounts
- `getServiceGLAccounts()` - Returns Service GL accounts
- `getWashGLAccounts()` - Returns Wash GL accounts
- `getEstateGLAccounts()` - Returns Estate GL accounts

---

## Vertical-Specific Implementations

### 1. LaundryFlow (sageLaundrySync.js)

**Business Model**: One-time laundry orders with delivery

**GL Accounts**:

```
1200 = Sales - Wash & Fold Service
1201 = Sales - Ironing Service
1202 = Sales - Dry Cleaning Service
4100 = Discount - Loyalty Rewards
1210 = Sales - Delivery Charges
```

**Inventory Concept**: Orders with items (wash-fold, ironing, dry-cleaning)

**Sync Flow**:

```
Customer Created
      ↓
Order Placed (with items: WASH_FOLD, IRONING, DRY_CLEANING)
      ↓
Order Completed
      ↓
createInvoiceForOrder() {
  - Map service types → GL accounts
  - Calculate subtotal + 15% VAT
  - Create Sage invoice
  - Store sageInvoiceId on order
}
      ↓
Payment Received
      ↓
markInvoicePaid()
```

**Key Features**:

- Service type-specific GL accounts
- Weight-based pricing support
- Driver assignment tracking
- Loyalty discount handling

**Unique Aspects**:

- Bulk pickup support (multiple orders per complex)
- Loyalty points deduction from revenue
- Weight estimation for pricing

---

### 2. BeautyFlow (sageBeautySync.js)

**Business Model**: Appointment-based services with stylist commission

**GL Accounts**:

```
1300-1309 = Sales - By Service Type (Hair, Nails, Spa, etc.)
4101 = Stylist Commission Expense
4102 = Beauty Service Discount
```

**Inventory Concept**: Booking/Appointment records with stylist attached

**Sync Flow**:

```
Customer Created
      ↓
Booking Created (service + stylist + date/time)
      ↓
Booking Completed
      ↓
createInvoiceForBooking() {
  - Get service type → GL account
  - Calculate commission: 30% to stylist, 70% to business
  - Only tax the business portion (70%)
  - Create Sage invoice
  - Store sageInvoiceId on booking
}
      ↓
Payment Received
      ↓
recordBookingPayment()
```

**Key Features**:

- Stylist commission automatic deduction
- Service type-specific pricing
- Appointment date tracking
- Tax only on net revenue (after commission)

**Unique Aspects**:

- Commission tracking per stylist
- Service bundle support
- Customer review integration
- Availability slot management

**Financial Report Example**:

```javascript
{
  totalBookings: 45,
  totalRevenue: 8500.00,
  totalCommissions: 2550.00 (30% × 8500),
  netRevenue: 5950.00,
  stylistBreakdown: {
    stylist_123: {
      name: "Sarah Smith",
      bookings: 12,
      revenue: 2400.00,
      commission: 720.00
    }
  }
}
```

---

### 3. ServiceFlow (sageServiceSync.js)

**Business Model**: On-demand service provider network

**GL Accounts**:

```
1400-1409 = Sales - By Service Category (Plumbing, Electrical, etc.)
4200 = Service Provider Payment (supplier expense)
4201 = Service Discount
```

**Inventory Concept**: Appointments with provider assignment

**Sync Flow**:

```
Service Provider Registered → Create as "Supplier" in Sage
Customer → Create as "Customer" in Sage
      ↓
Appointment Requested
      ↓
Appointment Completed
      ↓
createInvoiceForAppointment() {
  - Get category type → GL account
  - Calculate cost: actual cost if known, else estimated
  - Add 15% VAT
  - Create Sage invoice to customer
  - Record provider payment separately as supplier expense
}
      ↓
Payment from Customer
      ↓
recordAppointmentPayment()
```

**Key Features**:

- Dual-side accounting (customer invoice + provider payment)
- Category-specific GL accounts
- Estimated vs. actual costing
- Review/rating integration

**Unique Aspects**:

- Service provider verification
- Multi-category providers
- Certification tracking
- Rating-based provider selection

---

### 4. WashFlow (sageWashSync.js)

**Business Model**: Self-service car wash bay rental by the hour

**GL Accounts**:

```
1500 = Sales - Self-Service Wash
1501 = Sales - Assisted Wash
1502 = Sales - Bay Rental Hourly
1503 = Sales - Vehicle Care Products
1504 = Cost of Load Shedding Downtime
4300 = Wash Service Discount
```

**Inventory Concept**: Bay capacity, vehicle registrations, queue sessions

**Sync Flow**:

```
Bay Created (capacity, price/hour)
Vehicle Registered (license plate, make/model)
      ↓
Customer Enters Queue
      ↓
Queue Session Completed
      ↓
createInvoiceForQueueSession() {
  - Calculate: minutes uused × (price per hour / 60)
  - Include vehicle reference as inventory item
  - Add 15% VAT
  - Create Sage invoice
  - Store sageInvoiceId on queue record
}
      ↓
Payment (immediate or via invoice)
      ↓
recordQueueSessionPayment()
```

**Key Features**:

- Time-based billing (minutes → GL account quantity)
- Vehicle tracking as inventory items
- Bay utilization metrics
- Load shedding impact tracking

**Unique Aspects**:

- Real-time queue management
- Automated invoice creation after session
- Instant payment or invoice option
- Vehicle history tracking
- Peak hour pricing support

**Financial Report Example**:

```javascript
{
  totalSessions: 230,
  totalRevenue: 12500.00,
  bayUtilization: {
    bay_001: {
      bayNumber: "A1",
      sessions: 45,
      totalMinutes: 2880,  // 48 hours
      revenue: 2880.00,
      avgSessionTime: 64 // minutes
    }
  },
  topCustomers: [
    {
      name: "John Doe",
      sessions: 15,
      totalSpent: 450.00,
      vehicles: ["ABC 123", "XYZ 789"]
    }
  ]
}
```

---

### 5. EstateFlow (sageEstateSync.js)

**Business Model**: Property sales/rental with deposits and commissions

**GL Accounts**:

```
1600 = Income - Rental Commission
1601 = Income - Sales Commission
1602 = Income - Property Management Fee
2100 = Liability - Rental Deposits Received
2101 = Liability - Purchase Deposits Received
5000 = Expense - Land Holding Cost
```

**Inventory Concept**: Property listings with status tracking

**Sync Flow**:

```
Property Created (as inventory asset)
Lead Generated (future customer)
      ↓
Application Submitted
      ↓
createDepositInvoice() {
  - Rental: 1 month rent as deposit
  - Purchase: 10% of purchase price as deposit
  - Create liability entry in Sage
  - Store sageInvoiceId on application
}
      ↓
Deposit Payment Received
      ↓
recordDepositPayment() → marks application as APPROVED
      ↓
Tenant Moves In / Deal Closes
      ↓
createCommissionInvoice() {
  - Rental: 10% of monthly rent
  - Sales: 5% of sales price
  - Create income entry in Sage
}
```

**Key Features**:

- Property asset inventory tracking
- Deposit liability management
- Commission calculation (rental vs. sales)
- Lead pipeline analysis
- Application workflow integration

**Unique Aspects**:

- Multi-status property tracking
- Lead scoring
- Showing schedule management
- Application approval workflow
- Property type differentiation

**Financial Report Example**:

```javascript
{
  applicationsReceived: 18,
  approvalsApproved: 12,
  approvalRate: 67,
  totalDepositsCollected: 45000.00,
  totalRentalCommissions: 8500.00,
  propertyStats: {
    totalListed: 42,
    byStatus: {
      "AVAILABLE": { count: 18, totalValue: 4200000 },
      "RENTED": { count: 20, totalValue: 3800000 },
      "SOLD": { count: 4, totalValue: 1200000 }
    },
    totalPortfolioValue: 9200000.00
  },
  leadFunnel: {
    "NEW": 8,
    "CONTACTED": 12,
    "VIEWING_SCHEDULED": 5,
    "VIEWING_COMPLETED": 3,
    "OFFER_MADE": 1,
    "CLOSED": 1
  }
}
```

---

## GL Account Structure

### Standardized GL Account Format

All GL accounts follow a consistent structure:

```javascript
{
  code: String,             // 4-digit code (1000-5999)
  description: String,      // Account name
  taxCode: String,          // T0 (Zero VAT), T1 (15% VAT), T2 (Exempt)
}
```

### GL Account Ranges by Vertical

```
Sales Accounts (1000-1999):
- 1200-1210: LaundryFlow Services
- 1300-1309: BeautyFlow Services
- 1400-1409: ServiceFlow Services
- 1500-1504: WashFlow Services
- 1600-1603: EstateFlow Services

Discount Accounts (4000-4999):
- 4100-4102: LaundryFlow Discounts
- 4101-4102: BeautyFlow (Commission, Discount)
- 4200-4201: ServiceFlow Discounts
- 4300: WashFlow Discounts

Liability Accounts (2000-2999):
- 2100-2101: EstateFlow Deposits

Expense Accounts (5000-5999):
- 5000: EstateFlow Land Holding Costs
```

---

## Inventory Management

### Inventory Item Strategy

Instead of managing traditional product inventory, each vertical registers their business-specific "items" for tracking purposes:

#### LaundryFlow

**What**: Order items (weight, service types)

```javascript
// Tracked in: prisma Order.items
{
  serviceType: "WASH_FOLD" | "IRONING" | "DRY_CLEANING",
  quantity: Number,           // typically unit count
  price: Number               // service price
}
```

#### BeautyFlow

**What**: Service bookings with stylist

```javascript
// Tracked in: prisma Booking
{
  serviceId: String,          // BeautyService
  stylistId: String,          // Stylist provider
  totalAmount: Number,        // Full booking price
  // Commission: 30% → stylist, 70% → business
}
```

#### ServiceFlow

**What**: Appointment with service provider

```javascript
// Tracked in: prisma ServiceAppointment
{
  categoryId: String,         // Service category
  providerId: String,         // Service provider
  estimatedCost: Number,
  actualCost: Number
}
```

#### WashFlow

**What**: Vehicle registrations and bay sessions

```javascript
// Vehicles tracked in: prisma WashVehicle
{
  licensePlate: String,
  vehicleType: String,        // CAR, SUV, VAN, TRUCK
  make: String,
  model: String
}

// Sessions tracked in: prisma WashQueue
{
  bayId: String,
  customerId: String,
  vehicleId: String,
  estimatedDuration: Number,  // minutes
  totalCost: Number
}
```

#### EstateFlow

**What**: Property listings and applications

```javascript
// Properties tracked in: prisma Property
{
  address: String,
  propertyType: String,       // APARTMENT, HOUSE, etc.
  price: Number,
  status: String              // AVAILABLE, RENTED, SOLD, etc.
}

// Applications tracked in: prisma PropertyApplication
{
  applicationType: String,    // RENTAL | PURCHASE
  monthlyIncome: Number,
  status: String              // PENDING, APPROVED, REJECTED
}
```

---

## Financial Reporting

### Common Report Structure

Each vertical implements `get{Vertical}FinancialReport(startDate, endDate)`:

```javascript
return {
  period: String,
  totalTransactions: Number,
  totalRevenue: Number,
  totalTax: Number,
  netRevenue: Number,
  // Vertical-specific breakdown
  breakdown: {}, // see below
};
```

### Vertical-Specific Breakdowns

**LaundryFlow**: Service breakdown (WASH_FOLD %, IRONING %, etc.)
**BeautyFlow**: Stylist breakdown with commission tracking
**ServiceFlow**: Provider breakdown and category breakdown
**WashFlow**: Bay utilization and customer frequency
**EstateFlow**: Property status and lead funnel conversion

---

## Integration Examples

### Example 1: Create LaundryFlow Order Invoice

```javascript
const order = await prisma.order.findUnique({
  where: { id: "order_123" },
  include: { customer: true, items: true },
});

// Step 1: Sync customer if needed
if (!order.customer.sageCustomerId) {
  const sageCustomer = await sageContactsService.createCustomer({
    name: order.customer.name,
    phone: order.customer.phone,
    email: order.customer.email,
  });
  order.customer.sageCustomerId = sageCustomer.id;
}

// Step 2: Map items to GL accounts
const glAccounts = {
  WASH_FOLD: "1200",
  IRONING: "1201",
  DRY_CLEANING: "1202",
};

const invoiceItems = order.items.map((item) => ({
  description: item.serviceType.replace(/_/g, " "),
  quantity: item.quantity,
  price: item.price,
  glAccount: glAccounts[item.serviceType] || "1200",
}));

// Step 3: Calculate totals
const subtotal = invoiceItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
const taxAmount = Math.round(subtotal * 0.15 * 100) / 100;
const total = subtotal + taxAmount;

// Step 4: Create Sage invoice
const sageInvoice = await sageInvoicesService.createSalesInvoice({
  customerId: order.customer.sageCustomerId,
  invoiceDate: new Date(order.createdAt).toISOString().split("T")[0],
  dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0],
  items: invoiceItems,
  taxAmount,
  total,
});

// Step 5: Store invoice reference
await prisma.order.update({
  where: { id: order.id },
  data: {
    sageInvoiceId: sageInvoice.id,
    invoiceNumber: sageInvoice.invoiceNumber,
    sageSyncedAt: new Date(),
  },
});
```

### Example 2: Create BeautyFlow Booking Invoice with Commission

```javascript
const booking = await prisma.booking.findUnique({
  where: { id: "booking_456" },
  include: { customer: true, stylist: true, service: true }
});

// Step 1-2: Sync customer
if (!booking.customer.sageCustomerId) {
  const sageCustomer = await sageContactsService.createCustomer({...});
  booking.customer.sageCustomerId = sageCustomer.id;
}

// Step 3: Create invoice with commission handling
const glAccounts = {
  "HAIR_CUT": "1300",
  "MAKEUP": "1305",
  // ... other service types
};

// Calculate commission split
const commissionRate = 0.30;
const totalAmount = booking.totalAmount;
const stylistCommission = Math.round(totalAmount * commissionRate * 100) / 100;
const businessRevenue = totalAmount - stylistCommission;

// Only tax business revenue
const taxAmount = Math.round(businessRevenue * 0.15 * 100) / 100;
const invoiceTotal = totalAmount + taxAmount;

const invoiceItems = [
  {
    description: `${booking.service.name} - ${booking.stylist.user.name}`,
    quantity: 1,
    price: businessRevenue,  // After commission
    glAccount: glAccounts[booking.service.serviceType]
  }
];

// Step 4: Create Sage invoice
const sageInvoice = await sageInvoicesService.createSalesInvoice({
  customerId: booking.customer.sageCustomerId,
  invoiceDate: new Date(booking.bookingDate).toISOString().split('T')[0],
  dueDate: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
  items: invoiceItems,
  taxAmount,
  total: invoiceTotal
});

// Step 5: Store and track commission
await prisma.booking.update({
  where: { id: booking.id },
  data: {
    sageInvoiceId: sageInvoice.id,
    // Note: Store commission separately in accounting module
  }
});
```

### Example 3: Create WashFlow Queue Session Invoice

```javascript
const queueSession = await prisma.washQueue.findUnique({
  where: { id: "queue_789" },
  include: { customer: true, bay: true, vehicle: true },
});

// Step 1: Sync customer
if (!queueSession.customer.sageCustomerId) {
  await exports.syncCustomerToSage(queueSession.customer.id);
}

// Step 2: Register vehicle as inventory item (if first time)
if (queueSession.vehicle && !queueSession.vehicle.sageInventoryCode) {
  const inventoryItem = {
    code: `VEH-${queueSession.vehicle.licensePlate.replace(/\s/g, "")}`,
    description: `${queueSession.vehicle.year} ${queueSession.vehicle.make} ${queueSession.vehicle.model}`,
  };
  // Register in Sage
}

// Step 3: Calculate time-based pricing
const pricePerMinute = queueSession.bay.pricePerHour / 60;
const sessionPrice = queueSession.estimatedDuration * pricePerMinute;
const taxAmount = Math.round(sessionPrice * 0.15 * 100) / 100;
const total = sessionPrice + taxAmount;

const invoiceItems = [
  {
    description: `Bay ${queueSession.bay.bayNumber} - ${queueSession.estimatedDuration} minutes`,
    quantity: queueSession.estimatedDuration,
    price: pricePerMinute,
    glAccount: "1502", // Bay rental
  },
];

// Step 4: Create Sage invoice
const sageInvoice = await sageInvoicesService.createSalesInvoice({
  customerId: queueSession.customer.sageCustomerId,
  invoiceDate: new Date(queueSession.enteredAt).toISOString().split("T")[0],
  dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0],
  items: invoiceItems,
  taxAmount,
  total,
});

// Step 5: Update queue session
await prisma.washQueue.update({
  where: { id: queueSession.id },
  data: {
    sageInvoiceId: sageInvoice.id,
    totalCost: sessionPrice, // Store net cost
  },
});
```

### Example 4: Create EstateFlow Deposit Invoice

```javascript
const application = await prisma.propertyApplication.findUnique({
  where: { id: "app_999" },
  include: { property: true, customer: true },
});

// Step 1: Sync lead as customer
let sageCustomerId = application.customer.sageCustomerId;
if (!sageCustomerId) {
  const sageCustomer = await sageContactsService.createCustomer({
    name: application.customer.name,
    phone: application.customer.phone,
    email: application.customer.email,
  });
  sageCustomerId = sageCustomer.id;
}

// Step 2: Calculate deposit amount
let depositAmount = 0;
let glAccount = "";
switch (application.applicationType) {
  case "RENTAL":
    depositAmount = application.property.price; // 1 month rent
    glAccount = "2100"; // Rental deposit liability
    break;
  case "PURCHASE":
    depositAmount = Math.round(application.property.price * 0.1 * 100) / 100; // 10%
    glAccount = "2101"; // Purchase deposit liability
    break;
}

// Step 3: Create deposit invoice
const taxAmount = Math.round(depositAmount * 0.15 * 100) / 100;
const total = depositAmount + taxAmount;

const invoiceItems = [
  {
    description: `${application.applicationType} Deposit - ${application.property.address}`,
    quantity: 1,
    price: depositAmount,
    glAccount: glAccount,
  },
];

// Step 4: Create Sage invoice
const sageInvoice = await sageInvoicesService.createSalesInvoice({
  customerId: sageCustomerId,
  invoiceDate: new Date().toISOString().split("T")[0],
  dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0],
  items: invoiceItems,
  taxAmount,
  total,
});

// Step 5: Update application
await prisma.propertyApplication.update({
  where: { id: application.id },
  data: { sageInvoiceId: sageInvoice.id },
});
```

---

## Summary: Balance Between Generic and Specific

### What is Generic (Reused)

✅ `sageClient` - Authentication & HTTP handling  
✅ `sageInvoicesService` - Invoice create/update/retrieve  
✅ `sagePaymentsService` - Payment recording  
✅ `sageContactsService` - Customer/supplier management  
✅ `sageAccountsService` - GL account lookups

### What is Vertical-Specific (Unique)

🔹 GL account mappings (different codes per vertical)  
🔹 Invoice item structure (depends on business model)  
🔹 Commission/discount logic (unique per vertical)  
🔹 Financial reports (different metrics per vertical)  
🔹 Inventory concepts (orders vs appointments vs properties)

### Achieved Goals

✅ **No duplication**: Core Sage logic written once  
✅ **Vertical customization**: Each vertical adapts without modifying generic code  
✅ **Scalability**: Adding new vertical = create new `sage{Vertical}Sync.js` file  
✅ **Maintainability**: Bug fixes in sageInvoices apply to all verticals  
✅ **Flexibility**: Vertical-specific GL accounts and business rules properly isolated

---

**Document End**
