# DEVELOPMENT_SETUP.md

## LaundryFlow SA - Local Development Setup Guide

### 1. Prerequisites

- Node.js 18+
- npm (v9+) or yarn
- PostgreSQL 12+

### 2. Clone the Repository

```
git clone <your-repo-url>
cd LaundryFlow-SA
```

### 3. Backend Setup

- Copy the example environment file:

```
cd backend
cp .env.example .env
```

- Edit `.env` with your credentials (DB, API keys, etc).
- Install dependencies:

```
npm install
```

- Set up PostgreSQL database:

```
createdb laundryflow_dev
```

- Run migrations:

```
npx prisma migrate deploy
```

- (Optional) Seed the database:

```
npm run seed
```

- Start the backend server:

```
npm run dev
```

### 4. Frontend Setup

- (If applicable) Repeat similar steps in the `frontend` directory.

### 5. Testing

- Run backend tests:

```
npm test
```

### 6. Troubleshooting

- Ensure all environment variables are set.
- Check logs for errors.
- Confirm DB is running and accessible.

---

For more details, see the `.env.example` file and project documentation.
