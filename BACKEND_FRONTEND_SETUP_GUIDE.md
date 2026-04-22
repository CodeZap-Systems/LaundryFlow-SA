# LaundryFlow MVP - Complete Setup & Deployment Guide

This guide walks you through setting up and deploying the LaundryFlow MVP application (Backend + Frontend) on your local machine or production server.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Backend Setup](#backend-setup)
3. [Database Setup](#database-setup)
4. [Frontend Setup](#frontend-setup)
5. [Running the Application](#running-the-application)
6. [Troubleshooting](#troubleshooting)
7. [Deployment](#deployment)

---

## Prerequisites

### System Requirements

- **Node.js**: Version 18.0.0 or higher
- **npm**: Version 9.0.0 or higher
- **PostgreSQL**: Version 12 or higher (or access to Prisma Postgres)
- **Git**: For version control

### Check Your Versions

```bash
node --version  # Should be v18.0.0 or higher
npm --version   # Should be 9.0.0 or higher
psql --version  # For PostgreSQL
```

### Required API Credentials

You'll need the following:

1. **Sage Accounting**
   - API Key
   - Username
   - Base URL

2. **PayFast Payment Gateway**
   - Merchant ID
   - Merchant Key
   - Passphrase
   - Test Mode flag

3. **WhatsApp Business API**
   - Access Token
   - Phone Number ID
   - Business Account ID
   - Test Mode flag (optional)

---

## Backend Setup

### Step 1: Navigate to Backend Directory

```bash
cd backend
```

### Step 2: Install Dependencies

```bash
npm install
```

This installs all required packages including:

- Express.js (web framework)
- Prisma (database ORM)
- TypeScript (language)
- Winston (logging)
- Zod (validation)
- And more...

### Step 3: Create Environment File

Copy the example environment file:

```bash
cp .env.example .env
```

### Step 4: Configure Environment Variables

Edit `.env` with your actual values:

```env
# ============================================================================
# SERVER CONFIGURATION
# ============================================================================
NODE_ENV=development
PORT=3000
FRONTEND_URL=http://localhost:3001

# ============================================================================
# DATABASE CONFIGURATION
# ============================================================================
# Format: postgresql://USER:PASSWORD@HOST:PORT/DATABASE
# Example: postgresql://laundry_user:secure_password@localhost:5432/laundryflow_db
DATABASE_URL=postgresql://laundry_user:your_password@localhost:5432/laundryflow_db

# ============================================================================
# AUTHENTICATION
# ============================================================================
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
BCRYPT_ROUNDS=10

# ============================================================================
# SAGE ACCOUNTING INTEGRATION
# ============================================================================
SAGE_API_KEY=8C399659-628C-4EB2-A5D1-B76637E2B7F8
SAGE_USERNAME=dev@codezap.co.za
SAGE_BASE_URL=https://resellers.accounting.sageone.co.za/api/2.0.0/

# ============================================================================
# PAYFAST PAYMENT GATEWAY
# ============================================================================
PAYFAST_MERCHANT_ID=10000100
PAYFAST_MERCHANT_KEY=<PAYFAST_MERCHANT_KEY_PLACEHOLDER>
PAYFAST_PASSPHRASE=laundryflow_test_passphrase
PAYFAST_TEST_MODE=true

# ============================================================================
# WHATSAPP BUSINESS API
# ============================================================================
WHATSAPP_TOKEN=your-whatsapp-token
WHATSAPP_BUSINESS_ACCOUNT_ID=1750889252555262
WHATSAPP_PHONE_NUMBER_ID=1100193856500220
WHATSAPP_TEST_MODE=false
WHATSAPP_TEST_NUMBER=+1 555 195 2848

# ============================================================================
# FEATURE FLAGS (Enable/Disable Services)
# ============================================================================
ENABLE_SAGE_SYNC=true
ENABLE_PAYFAST=true
ENABLE_WHATSAPP=true
```

**⚠️ Important**: Never commit `.env` to version control. It contains secrets!

---

## Database Setup

### Step 1: Create PostgreSQL Database

#### Option A: Using PostgreSQL Command Line

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE laundryflow_db;
CREATE USER laundry_user WITH PASSWORD 'secure_password';
ALTER ROLE laundry_user SET client_encoding TO 'utf8';
ALTER ROLE laundry_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE laundry_user SET default_transaction_deferrable TO on;
ALTER ROLE laundry_user SET default_transaction_read_only TO off;
GRANT ALL PRIVILEGES ON DATABASE laundryflow_db TO laundry_user;
\q
```

Update your `.env` with the connection string:

```env
DATABASE_URL=postgresql://laundry_user:secure_password@localhost:5432/laundryflow_db
```

#### Option B: Using Prisma Postgres (Cloud)

If you don't have PostgreSQL installed locally:

```bash
# Install Prisma CLI
npm install -g prisma

# Create a Prisma Postgres database (requires login)
prisma db create
```

The connection string will be added to your `.env` automatically.

### Step 2: Run Database Migrations

Migrations create all required tables in your database:

```bash
# Run migrations
npx prisma migrate deploy
```

Or in development mode (creates migration file):

```bash
npx prisma migrate dev --name init
```

This will:

1. Create all database tables
2. Set up relationships and indexes
3. Display the schema in Prisma Studio

### Step 3: Verify Database Setup

View your database schema:

```bash
npx prisma studio
```

This opens a web interface showing all your database tables and data.

---

## Frontend Setup (Optional - Separate Directory)

The frontend is located in the `frontend/` directory at the root level.

### Step 1: Navigate to Frontend Directory

```bash
cd frontend
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Create Environment File

```bash
cp .env.example .env.local
```

### Step 4: Configure Frontend Environment

Edit `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### Step 5: Start Frontend Development Server

```bash
npm run dev
```

Frontend will be available at `http://localhost:3001`

---

## Running the Application

### Terminal Setup

Open 3 terminals:

**Terminal 1 - Backend**:

```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend** (Optional):

```bash
cd frontend
npm run dev
```

**Terminal 3 - Database Admin** (Optional):

```bash
cd backend
npx prisma studio
```

### Verify Everything is Running

1. **Backend Health Check**:

   ```bash
   curl http://localhost:3000/health
   ```

   Expected response:

   ```json
   {
     "status": "healthy",
     "timestamp": "2024-01-15T10:30:00.000Z",
     "uptime": 5.234
   }
   ```

2. **API Documentation**:
   Open `http://localhost:3000/api` in your browser

3. **Frontend** (if started):
   Open `http://localhost:3001` in your browser

4. **Database Explorer**:
   Open `http://localhost:5555` (Prisma Studio) to browse data

---

## API Quick Start Examples

### Create a Customer

```bash
curl -X POST http://localhost:3000/api/customers \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+27123456789",
    "password": "SecurePassword123!",
    "address": "123 Main St"
  }'
```

### Create an Order

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "customer-id-from-above",
    "pickupAddress": "123 Main St",
    "pickupTime": "2024-01-15T14:00:00Z",
    "items": [
      {
        "serviceType": "WASH_FOLD",
        "quantity": 2,
        "price": 50.00
      }
    ]
  }'
```

### Get Orders Report

```bash
curl http://localhost:3000/api/reports/dashboard \
  -H "Accept: application/json"
```

---

## Testing

### Run Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Generate Coverage Report

```bash
npm run test:coverage
```

---

## Troubleshooting

### Issue: "Cannot find module 'dotenv'"

**Solution**:

```bash
npm install dotenv
```

### Issue: "PostgreSQL connection refused"

**Solution**:

1. Ensure PostgreSQL is running:

   ```bash
   # macOS
   brew services start postgresql

   # Linux
   sudo systemctl start postgresql

   # Windows
   # Use PostgreSQL Services app
   ```

2. Check DATABASE_URL in `.env`

3. Verify credentials:
   ```bash
   psql -U laundry_user -d laundryflow_db -h localhost
   ```

### Issue: "Port 3000 already in use"

**Solution**:

```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>

# Or use different port
PORT=3001 npm run dev
```

### Issue: "Database migrations failed"

**Solution**:

```bash
# Reset database (development only!)
npx prisma migrate reset --force

# Then run migrations again
npx prisma migrate deploy
```

### Issue: "WhatsApp/PayFast integration not working"

**Solution**:

1. Verify API credentials in `.env` are correct
2. Check feature flags are enabled:
   ```env
   ENABLE_WHATSAPP=true
   ENABLE_PAYFAST=true
   ```
3. Check logs for detailed errors:
   ```bash
   tail -f logs/error.log
   ```

### Issue: "Type errors after npm install"

**Solution**:

```bash
# Regenerate Prisma client
npx prisma generate

# Rebuild TypeScript
npm run build
```

---

## Deployment

### Build for Production

```bash
npm run build
```

This creates optimized code in the `dist/` directory.

### Environment for Production

Create a production `.env` file with:

- NODE_ENV=production
- Real database credentials
- Real API credentials (no test keys)
- Strong JWT_SECRET

### Run Production Server

```bash
npm start
```

Or using PM2 for process management:

```bash
npm install -g pm2
pm2 start npm --name laundryflow -- start
pm2 save
pm2 startup
```

### Docker Deployment

If you have Docker:

```bash
# Build image
docker build -t laundryflow-api .

# Run container
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://... \
  -e SAGE_API_KEY=... \
  laundryflow-api
```

### Deployment Checklist

- [ ] All environment variables configured
- [ ] Database migrations applied
- [ ] All API credentials verified
- [ ] HTTPS enabled (in production)
- [ ] CORS properly configured
- [ ] Logging set up
- [ ] Backup strategy in place
- [ ] Error monitoring configured

---

## Project Structure Summary

```
LaundryFlow-SA/
├── backend/                    # Node.js Express API
│   ├── src/
│   │   ├── server.ts          # Main Express app
│   │   ├── controllers/       # Request handlers
│   │   ├── routes/            # API routes
│   │   ├── services/          # Business logic & integrations
│   │   ├── schemas/           # Input validation
│   │   └── utils/             # Helpers & logger
│   ├── prisma/
│   │   └── schema.prisma      # Database schema
│   ├── package.json           # Dependencies
│   ├── .env.example           # Environment template
│   └── README.md              # Backend docs
├── frontend/                   # Next.js React app
│   ├── app/                   # Next.js pages & components
│   ├── components/            # React components
│   ├── lib/                   # Utilities
│   └── package.json           # Dependencies
└── docs/                      # Documentation
```

---

## Next Steps

1. **Test the API**: Use Postman or curl to test endpoints
2. **Seed sample data**: Run `npm run db:seed` to add test data
3. **Explore Prisma Studio**: Run `npx prisma studio` to see data
4. **Review logs**: Check `logs/error.log` for any issues
5. **Deploy**: Follow deployment section when ready

---

## Support & Resources

- **API Documentation**: `http://localhost:3000/api`
- **Database Schema**: View in Prisma Studio
- **Logs**: Check `logs/error.log`
- **Error Messages**: Read the response body for details

---

## Quick Commands Reference

```bash
# Backend
npm install              # Install dependencies
npm run dev             # Start development server
npm run build           # Build for production
npm start              # Run production server
npm test               # Run tests
npx prisma studio     # Open database explorer
npx prisma migrate dev --name <name>  # Create migration

# Frontend
npm install            # Install dependencies
npm run dev           # Start development server
npm run build         # Build for production
npm start            # Run production server
```

---

Created: January 2024
Version: 1.0.0 MVP
