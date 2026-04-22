# LaundryFlow Backend API

Production-ready MVP backend for the LaundryFlow laundry management platform.

## Features

- ✅ **Order Management**: Create, track, and manage laundry orders
- ✅ **Customer Management**: Manage customer profiles and loyalty points
- ✅ **Driver Assignment**: Assign drivers for pickup and delivery
- ✅ **Payment Processing**: Integrated PayFast payment gateway
- ✅ **Loyalty System**: Points accumulation and redemption
- ✅ **Notifications**: WhatsApp order confirmations and status updates
- ✅ **Accounting Integration**: Sage invoicing system integration
- ✅ **Reporting**: Dashboard metrics and revenue reports
- ✅ **Error Handling**: Global error handling with comprehensive logging
- ✅ **Validation**: Input validation for all API endpoints

## Technology Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **API**: RESTful JSON API
- **Testing**: Jest
- **Logging**: Winston
- **Validation**: Zod

## Prerequisites

- Node.js 18 or higher
- PostgreSQL 12 or higher
- npm or yarn package manager

## Quick Start

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment

Copy the example environment file and update with your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Server
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3001

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/laundryflow_db

# Authentication
JWT_SECRET=your-secret-key
BCRYPT_ROUNDS=10

# Sage Accounting API
SAGE_API_KEY=your-sage-api-key
SAGE_USERNAME=your-sage-username
SAGE_BASE_URL=https://resellers.accounting.sageone.co.za/api/2.0.0/

# PayFast Payment Gateway
PAYFAST_MERCHANT_ID=your-merchant-id
PAYFAST_MERCHANT_KEY=your-merchant-key
PAYFAST_PASSPHRASE=your-passphrase
PAYFAST_TEST_MODE=true

# WhatsApp Business API
WHATSAPP_TOKEN=your-whatsapp-token
WHATSAPP_BUSINESS_ACCOUNT_ID=your-business-account-id
WHATSAPP_PHONE_NUMBER_ID=your-phone-number-id
WHATSAPP_TEST_MODE=false

# Feature Flags
ENABLE_SAGE_SYNC=true
ENABLE_PAYFAST=true
ENABLE_WHATSAPP=true
```

### 3. Setup Database

Create the PostgreSQL database:

```bash
createdb laundryflow_db
```

Run Prisma migrations to create the schema:

```bash
npx prisma migrate deploy
```

Or in development, use:

```bash
npx prisma migrate dev --name init
```

### 4. (Optional) Seed Sample Data

```bash
npx prisma db seed
```

### 5. Build TypeScript

```bash
npm run build
```

### 6. Start the Server

**Development mode** (with hot-reload):

```bash
npm run dev
```

**Production mode**:

```bash
npm run build
npm start
```

### Security And Prelaunch Validation

Run production-grade environment checks before launch:

```bash
npm run validate:env
```

Ensure bootstrap admin credentials are present and valid:

```bash
npm run admin:ensure
npm run smoke:admin
```

Run full prelaunch validation pipeline:

```bash
npm run prelaunch:validate
```

Generate and verify PostgreSQL backups (PowerShell):

```bash
npm run backup:db
npm run backup:verify
```

Run launch gate decision script (GO/NO-GO):

```bash
npm run launch:gate
```

ISO 27001 implementation evidence template is available at `scripts/iso27001-evidence-checklist.md`.

The server will start on `http://localhost:3001`

Check health: `http://localhost:3001/health`
API docs: `http://localhost:3001/api`

## API Endpoints

### Orders

- `POST /api/orders` - Create a new order
- `GET /api/orders` - Get all orders (with filtering)
- `GET /api/orders/:id` - Get order details
- `PATCH /api/orders/:id/status` - Update order status
- `PATCH /api/orders/:id/assign-driver` - Assign driver to order
- `DELETE /api/orders/:id` - Delete order (PENDING only)

### Customers

- `POST /api/customers` - Create a new customer
- `GET /api/customers` - Get all customers (with search)
- `GET /api/customers/:id` - Get customer details
- `PATCH /api/customers/:id` - Update customer info
- `DELETE /api/customers/:id` - Delete customer

### Drivers

- `GET /api/drivers` - Get all drivers
- `GET /api/drivers/:id` - Get driver details
- `PATCH /api/drivers/:id/availability` - Update availability

### Payments

- `POST /api/payments/initiate` - Initiate payment
- `GET /api/payments/order/:orderId` - Get payment status
- `POST /api/payments/confirm` - Confirm payment
- `POST /api/payments/webhook/payfast` - PayFast webhook handler

### Loyalty

- `GET /api/loyalty/balance/:customerId` - Get loyalty points
- `GET /api/loyalty/transactions/:customerId` - Get transaction history
- `GET /api/loyalty/rewards` - Get available rewards
- `POST /api/loyalty/redeem` - Redeem loyalty points

### Reports

- `GET /api/reports/dashboard` - Dashboard metrics
- `GET /api/reports/orders` - Orders report
- `GET /api/reports/revenue` - Revenue report
- `GET /api/reports/customers` - Customer metrics

## Testing

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Generate coverage report:

```bash
npm run test:coverage
```

## Project Structure

```
backend/
├── src/
│   ├── server.ts                 # Express app setup
│   ├── client/
│   │   └── prisma.ts            # Prisma client instance
│   ├── controllers/
│   │   ├── orders.ts            # Order handlers
│   │   ├── customers.ts         # Customer handlers
│   │   ├── drivers.ts           # Driver handlers
│   │   ├── payments.ts          # Payment handlers
│   │   ├── loyalty.ts           # Loyalty handlers
│   │   └── reports.ts           # Report handlers
│   ├── routes/
│   │   ├── orders.ts            # Order routes
│   │   ├── customers.ts         # Customer routes
│   │   ├── drivers.ts           # Driver routes
│   │   ├── payments.ts          # Payment routes
│   │   ├── loyalty.ts           # Loyalty routes
│   │   └── reports.ts           # Report routes
│   ├── middleware/
│   │   └── errorHandler.ts      # Global error handler
│   ├── schemas/
│   │   └── validationSchemas.ts # Input validation (Zod)
│   ├── services/
│   │   ├── sageLaundrySync.enhanced.js       # Sage integration
│   │   ├── payfastService.enhanced.js        # PayFast integration
│   │   ├── whatsappService.enhanced.js       # WhatsApp integration
│   │   └── featureFlags.enhanced.js          # Feature flags
│   └── utils/
│       └── logger.ts            # Winston logger
├── prisma/
│   └── schema.prisma            # Database schema
├── .env.example                 # Environment template
├── package.json                 # Dependencies
├── tsconfig.json               # TypeScript config
└── README.md                   # This file
```

## Environment Variables

| Variable                     | Description                          | Required |
| ---------------------------- | ------------------------------------ | -------- |
| NODE_ENV                     | Environment (development/production) | Yes      |
| PORT                         | Server port                          | Yes      |
| DATABASE_URL                 | PostgreSQL connection string         | Yes      |
| FRONTEND_URL                 | Frontend origin for CORS             | Yes      |
| JWT_SECRET                   | JWT signing secret                   | Yes      |
| SAGE_API_KEY                 | Sage Accounting API key              | Yes      |
| SAGE_USERNAME                | Sage Accounting username             | Yes      |
| SAGE_BASE_URL                | Sage Accounting API base URL         | Yes      |
| PAYFAST_MERCHANT_ID          | PayFast merchant ID                  | Yes      |
| PAYFAST_MERCHANT_KEY         | PayFast merchant key                 | Yes      |
| PAYFAST_PASSPHRASE           | PayFast passphrase                   | Yes      |
| WHATSAPP_TOKEN               | WhatsApp Business API token          | Yes      |
| WHATSAPP_BUSINESS_ACCOUNT_ID | WhatsApp Business account ID         | Yes      |
| WHATSAPP_PHONE_NUMBER_ID     | WhatsApp phone number ID             | Yes      |

## Error Handling

All errors are handled globally through the `errorHandler` middleware:

```typescript
// Errors are caught and returned in this format:
{
  status: "error",
  message: "Error message",
  errors?: [...] // Validation errors if applicable
}
```

HTTP Status Codes:

- `200` - Success
- `201` - Created
- `400` - Bad request (validation errors)
- `404` - Not found
- `500` - Server error

## Logging

Logs are written to:

- **Console**: All logs in development
- **File**: Error logs to `logs/error.log`

Log levels:

- `debug` - Detailed debugging information
- `info` - General informational messages
- `warn` - Warning messages
- `error` - Error messages

## Development

### Run with hot-reload

```bash
npm run dev
```

### Format code

```bash
npm run format
```

### Lint code

```bash
npm run lint
```

## Deployment

### Build for production

```bash
npm run build
```

This creates an optimized build in the `dist/` directory.

### Docker (Optional)

If you have Docker installed:

```bash
docker build -t laundryflow-api .
docker run -p 3001:3001 laundryflow-api
```

## Database Migrations

Create a new migration after schema changes:

```bash
npx prisma migrate dev --name description_of_changes
```

Apply migrations in production:

```bash
npx prisma migrate deploy
```

## Troubleshooting

### Database Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

- Ensure PostgreSQL is running
- Check DATABASE_URL in .env
- Verify database credentials

### Port Already in Use

```
Error: listen EADDRINUSE :::3001
```

- Change PORT in .env
- Or kill the process using the port

### TypeScript Compilation Error

```bash
npm run build
# Check the output for specific errors
```

### Prisma Issues

```bash
# Reset database (development only!)
npx prisma migrate reset

# Generate Prisma client
npx prisma generate
```

## Support

For issues or questions:

1. Check the logs in `logs/error.log`
2. Review API response error messages
3. Ensure all environment variables are set correctly
4. Check database connectivity

## License

Proprietary - LaundryFlow Team 2024
