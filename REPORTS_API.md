# LaundryFlow SA - Reports API Documentation

## Overview

The Reports API provides comprehensive analytics and reporting capabilities for administrators. All endpoints require admin authentication via JWT token.

## Authentication

All report endpoints require:
1. Valid JWT token (from login)
2. Admin role (`ADMIN` in user record)

Include in request header:
```
Authorization: Bearer YOUR_JWT_TOKEN
```

## Endpoints

### 1. Daily Report (JSON)
**Endpoint:** `GET /api/reports/daily`

**Query Parameters:**
- `date` (required): Date in YYYY-MM-DD format

**Response:**
```json
{
  "success": true,
  "data": {
    "date": "2024-01-15",
    "timestamp": "2024-01-16T10:30:00.000Z",
    "summary": {
      "totalOrders": 45,
      "completedOrders": 43,
      "pendingOrders": 2,
      "totalRevenue": 2850.50,
      "averageOrderValue": 63.35
    },
    "serviceBreakdown": {
      "WASH_DRY": { "count": 20, "revenue": 1200 },
      "WASH_ONLY": { "count": 15, "revenue": 750 },
      "DRY_ONLY": { "count": 10, "revenue": 400 }
    },
    "statusBreakdown": {
      "PENDING": 2,
      "PICKUP_SCHEDULED": 5,
      "COMPLETED": 38
    },
    "topCustomers": [
      {
        "id": "user-123",
        "name": "John Doe",
        "phone": "+27123456789",
        "orders": 4,
        "spent": 252.00
      }
    ],
    "loyaltyMetrics": {
      "pointsEarned": 1425,
      "pointsRedeemed": 500,
      "transactionCount": 35
    }
  }
}
```

**Example:**
```bash
curl -X GET "http://localhost:3000/api/reports/daily?date=2024-01-15" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

### 2. Daily Report (CSV)
**Endpoint:** `GET /api/reports/daily/csv`

**Query Parameters:**
- `date` (required): Date in YYYY-MM-DD format

**Response:** CSV file download with:
- Daily summary (orders, revenue, metrics)
- Service breakdown
- Status breakdown
- Top 10 customers
- Loyalty metrics

**Example:**
```bash
curl -X GET "http://localhost:3000/api/reports/daily/csv?date=2024-01-15" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -o "LaundryFlow_Daily_Report_2024-01-15.csv"
```

---

### 3. Weekly Report (JSON)
**Endpoint:** `GET /api/reports/weekly`

**Query Parameters:**
- `start` (required): Monday date in YYYY-MM-DD format

**Response:**
```json
{
  "success": true,
  "data": {
    "weekStart": "2024-01-08",
    "weekEnd": "2024-01-14",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "summary": {
      "totalOrders": 320,
      "totalRevenue": 19840.00,
      "averagePerDay": 2834.29,
      "averageOrderValue": 61.94
    },
    "dailyBreakdown": [
      {
        "date": "2024-01-08",
        "dayOfWeek": "Monday",
        "totalOrders": 42,
        "completedOrders": 41,
        "pendingOrders": 1,
        "totalRevenue": 2652.00,
        "averageOrderValue": 63.14
      },
      // ... 6 more days
    ]
  }
}
```

**Example:**
```bash
curl -X GET "http://localhost:3000/api/reports/weekly?start=2024-01-08" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

### 4. Monthly Report (JSON)
**Endpoint:** `GET /api/reports/monthly`

**Query Parameters:**
- `year` (required): Year (e.g., 2024)
- `month` (required): Month (1-12)

**Response:**
```json
{
  "success": true,
  "data": {
    "month": "01",
    "year": 2024,
    "timestamp": "2024-02-01T10:30:00.000Z",
    "summary": {
      "totalOrders": 1350,
      "completedOrders": 1320,
      "totalRevenue": 84725.50,
      "averageOrderValue": 62.76
    },
    "growth": {
      "orderGrowth": 12.5,
      "revenueGrowth": 15.3
    },
    "serviceBreakdown": {
      "WASH_DRY": { "count": 700, "revenue": 42000 },
      "WASH_ONLY": { "count": 450, "revenue": 22500 },
      "DRY_ONLY": { "count": 200, "revenue": 8000 }
    },
    "dailyBreakdown": {
      "2024-01-01": { "orders": 45, "revenue": 2850 },
      // ... data for all days of month
    },
    "loyaltyMetrics": {
      "pointsEarned": 42362,
      "pointsRedeemed": 18500,
      "netPoints": 23862,
      "transactionCount": 1245
    }
  }
}
```

**Example:**
```bash
curl -X GET "http://localhost:3000/api/reports/monthly?year=2024&month=1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

### 5. Monthly Report (CSV)
**Endpoint:** `GET /api/reports/monthly/csv`

**Query Parameters:**
- `year` (required): Year
- `month` (required): Month (1-12)

**Response:** CSV file with:
- Monthly summary
- Growth metrics (vs previous month)
- Service breakdown
- Daily breakdown (all days in month)
- Loyalty metrics

**Example:**
```bash
curl -X GET "http://localhost:3000/api/reports/monthly/csv?year=2024&month=1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -o "LaundryFlow_Monthly_Report_2024-01.csv"
```

---

### 6. Sage Accounting Export
**Endpoint:** `GET /api/reports/sage-export`

**Query Parameters:**
- `from` (required): Start date YYYY-MM-DD
- `to` (required): End date YYYY-MM-DD

**Response:** CSV file (Sage accounting format) with columns:
- Date
- Description
- Reference (order ID)
- Amount
- Account Code (1200 = Sales)
- Tax Code (T1 = VAT)
- Department Code (LAUNDRY)

**Format Example:**
```
Date,Description,Reference,Amount,Account Code,Tax Code,Department Code
2024-01-01,Laundry Service - WASH DRY,ORD-ABC12345,63.50,1200,T1,LAUNDRY
2024-01-02,Laundry Service - WASH ONLY,ORD-DEF67890,42.00,1200,T1,LAUNDRY
```

**Example:**
```bash
curl -X GET "http://localhost:3000/api/reports/sage-export?from=2024-01-01&to=2024-01-31" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -o "LaundryFlow_Sage_Export_2024-01-01_to_2024-01-31.csv"
```

---

## CSV Download Headers

All CSV endpoints automatically set proper headers for file download:
```
Content-Type: text/csv; charset=utf-8
Content-Disposition: attachment; filename="LaundryFlow_[Type]_[Period].csv"
```

Browser will automatically download files with appropriate names.

---

## Error Responses

### Missing Authentication
```json
{
  "error": "Unauthorized",
  "message": "No token provided"
}
```

### Invalid Token
```json
{
  "error": "Unauthorized",
  "message": "Invalid or expired token"
}
```

### Insufficient Permissions
```json
{
  "error": "Forbidden",
  "message": "Admin access required"
}
```

### Invalid Date Format
```json
{
  "error": "Invalid date format. Use YYYY-MM-DD"
}
```

### Invalid Date Range
```json
{
  "error": "Invalid date range. \"from\" date must be before \"to\" date"
}
```

---

## Rate Limiting

No explicit rate limiting is currently implemented, but consider implementing rate limiting middleware for production:
- Suggested: 100 requests per admin per hour
- Or: 1000 report requests per day per instance

---

## Notes

### Date Handling
- All dates are handled as UTC
- When querying daily reports, the date must be in YYYY-MM-DD format (no time component)
- Weekly reports should start on a Monday
- Monthly reports are 00:00:00 UTC on the 1st to 23:59:59 UTC on the last day

### Revenue Calculations
- All revenue values are rounded to 2 decimal places
- `averageOrderValue = totalRevenue / totalOrders`
- Includes only completed ORDERS for Sage export (status = 'COMPLETED')

### Growth Metrics (Monthly)
- `orderGrowth` = ((current month - previous month) / previous month) * 100
- `revenueGrowth` = ((current revenue - previous revenue) / previous revenue) * 100
- If previous month has no data, growth shows 0 or 100

### Loyalty Metrics
- Points EARNED: Sum of all transactions with type='EARNED'
- Points REDEEMED: Absolute value of all transactions with type='REDEEMED'
- Net Points: Earned - Redeemed

---

## Integration Examples

### Postman Collection

All endpoints are included in the LaundryFlow_SA_API_Collection.json:
- Folder: Reports
- Pre-configured with auth headers
- Sample query parameters
- Environment variables for dates

### Frontend Dashboard

Reports can be displayed in admin dashboard:
1. Tab for "Reports" in dashboard
2. Date picker for daily/weekly/monthly selection
3. "Download CSV" buttons for export
4. Charts using Recharts library
5. Summary cards for KPIs

### Scheduled Reports

Consider implementing scheduled reports:
- Daily digest at 8 AM (previous day)
- Weekly summary every Monday morning
- Monthly report on 1st of next month
- Send via email to admin users

---

## Troubleshooting

**Q: CSV downloads not working**
A: Check browser corsSettings. Ensure backend allows CSV Content-Type.

**Q: Sage export amounts incorrect**
A: Verify all orders have correct `price` field. Ensure order status is 'COMPLETED'.

**Q: Missing data in reports**
A: Check Prisma database connection. Verify orders exist for the requested date range.

**Q: "Admin access required" error**
A: Verify logged-in user has `role: 'ADMIN'` in database. Check User record.
