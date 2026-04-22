# Business Signup + Service Setup - Integration Guide

## Overview

Implemented complete business operator signup flow with service template selection and custom service creation.

## Feature Checklist

- ✅ Operator signup form with business details
- ✅ Phone number availability checking
- ✅ Password strength validation
- ✅ Business registration (creates Business + User records)
- ✅ JWT token generation and storage
- ✅ Service template selection (5 predefined templates)
- ✅ Custom service creation
- ✅ Multi-step onboarding flow (Signup → Service Setup → Dashboard)
- ✅ Error handling and user feedback

## API Endpoints

### Operator Endpoints

```bash
POST /api/operators/signup
  Request: {
    businessName: string
    ownerName: string
    phone: string
    email: string
    location: string
    city: string
    whatsappPhone: string
    password: string (min 6 chars)
    confirmPassword: string
  }
  Response: { token, user: { id, name, phone, email, business: { id, name, location } } }
  Status: 201

POST /api/operators/verify-phone
  Request: { phone: string }
  Response: { available: boolean, message: string }
  Status: 200

GET /api/operators/:id
  Response: { id, name, phone, email, role, businessId, business: {...} }
  Status: 200

PATCH /api/operators/:id
  Request: { name?, email?, businessName?, location?, city?, whatsappPhone? }
  Response: Updated user object
  Status: 200
```

### Service Endpoints

```bash
GET /api/services/templates
  Response: Array of SERVICE_TEMPLATES
  Status: 200

POST /api/services/:businessId/setup
  Request: { selectedTemplates: string[] }  // Array of template names
  Response: { services: LaundryService[], count: number }
  Status: 201

POST /api/services/:businessId
  Request: {
    name: string
    description: string
    basePrice: number
    estimatedTime: number
    icon: string
    serviceType: string
  }
  Response: { service: LaundryService }
  Status: 201

GET /api/services/:businessId
  Response: { services: LaundryService[], count: number }
  Status: 200

PATCH /api/services/:serviceId
  Request: { name?, description?, basePrice?, estimatedTime?, icon?, isActive? }
  Response: Updated service object
  Status: 200

DELETE /api/services/:serviceId
  Status: 200
```

## Database Models Updated

### User (Auth)
```prisma
model User {
  id          String      @id @default(cuid())
  name        String
  phone       String      @unique
  email       String?
  password    String
  role        String      @default("CUSTOMER")  // CUSTOMER, OPERATOR
  businessId  String?
  business    Business?   @relation("OperatorBusiness")
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
}
```

### Business
```prisma
model Business {
  id            String      @id @default(cuid())
  name          String
  ownerName     String
  phone         String
  email         String?
  location      String?
  city          String?
  whatsappPhone String?
  vertical      String      @default("LAUNDRY")
  operator      User?       @relation("OperatorBusiness")
  services      LaundryService[]
  orders        Order[]
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt
}
```

### LaundryService
```prisma
model LaundryService {
  id              String    @id @default(cuid())
  businessId      String
  business        Business  @relation(fields: [businessId], references: [id])
  name            String
  description     String?
  basePrice       Float
  estimatedTime  Int       // hours
  icon            String    @default("🧺")
  serviceType     String    // WASH_FOLD, DRY_CLEANING, etc
  templateName    String?   // If from template
  isTemplate      Boolean   @default(false)
  isActive        Boolean   @default(true)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@unique([businessId, templateName])
}
```

## Frontend Pages

### 1. Operator Signup: `/auth/operator-signup`
- Business name input
- Owner name input
- Phone number with availability check
- Email input
- Location & City inputs
- WhatsApp number input
- Password strength validation
- Confirmation password
- Submit button (disabled if phone not available)
- Success message with redirect

### 2. Service Setup: `/operator/setup-services?businessId=<ID>`
- Step 1: Select from 5 templates
  - Wash & Fold (🧺)
  - Dry Cleaning (✨)
  - Duvet & Linen (🛏️)
  - Express Service (⚡)
  - Ironing Only (👔)
- Custom service form
- Review & confirm page
- Complete with redirect to dashboard

## Testing Workflow

### Test 1: Complete Signup Flow

```bash
# 1. Start frontend dev server
cd frontend
npm run dev
# Open http://localhost:3001/auth/operator-signup

# 2. Fill form
- Business Name: "Test Laundry Co"
- Owner Name: "John Doe"
- Phone: "+27712345678"
- Email: "john@laundry.test"
- Location: "Main Street 123"
- City: "Johannesburg"
- WhatsApp: "+27712345678"
- Password: "password123"
- Confirm: "password123"

# 3. Should see green checkmark for phone available
# 4. Click "Create Business" button

# Expected: 
# - User created with role "OPERATOR"
# - Business created with vertical "LAUNDRY"
# - JWT token stored in localStorage
# - Redirect to /operator/setup-services?businessId=<ID>
```

### Test 2: Service Template Selection

```bash
# 1. After signup, you're on /operator/setup-services?businessId=<ID>
# 2. Select templates:
#    - Check "Wash & Fold" 
#    - Check "Dry Cleaning"
#    - Check "Express Service"
# 3. Click "Next: Review & Finalize"
# 4. Review selected services
# 5. Click "Complete Setup"

# Expected:
# - POST /api/services/{businessId}/setup with selectedTemplates
# - 3 LaundryService records created
# - Redirect to /dashboard
```

### Test 3: Custom Service Addition

```bash
# 1. On service setup page, fill custom service form:
#    - Name: "Wedding Dress Cleaning"
#    - Description: "Specialist cleaning for wedding dresses"
#    - Price: "500"
#    - Processing Time: "96"
# 2. Click "Add Custom Service"
# 3. Service appears in list below
# 4. Select some templates + custom service
# 5. Complete setup

# Expected:
# - Both template and custom services created
# - Services appear in operator dashboard
```

### Test 4: Phone Availability Check

```bash
# 1. Enter phone number: "+27712345678" (from previous test)
# 2. Wait for availability check
# 3. Should show red text: "Phone number already registered"
# 4. Button should be disabled until valid phone entered

# Expected:
# - POST /api/operators/verify-phone called
# - Status shows "available: false"
# - UI shows error state
```

### Test 5: Edit Services (Post-Setup)

```bash
# 1. After setup completes, go to operator dashboard
# 2. Find Services section
# 3. Edit a service:
#    - Update name: "Wash & Fold Premium"
#    - Update price: "75"
# 4. Save changes

# Expected:
# - PATCH /api/services/{serviceId} called
# - Service updated in database
# - UI reflects changes
```

## cURL Test Examples

### Create Business (Signup)
```bash
curl -X POST http://localhost:3000/api/operators/signup \
  -H "Content-Type: application/json" \
  -d '{
    "businessName": "Fresh Laundry",
    "ownerName": "Jane Smith",
    "phone": "+27788888888",
    "email": "jane@laundry.co.za",
    "location": "Oxford Street",
    "city": "Cape Town",
    "password": "password123",
    "confirmPassword": "password123"
  }'
```

### Check Phone Availability
```bash
curl -X POST http://localhost:3000/api/operators/verify-phone \
  -H "Content-Type: application/json" \
  -d '{ "phone": "+27788888888" }'
```

### Setup Selected Templates
```bash
curl -X POST http://localhost:3000/api/services/{businessId}/setup \
  -H "Content-Type: application/json" \
  -d '{
    "selectedTemplates": ["WASH_FOLD", "DRY_CLEANING", "EXPRESS"]
  }'
```

### Create Custom Service
```bash
curl -X POST http://localhost:3000/api/services/{businessId} \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alterations",
    "description": "Clothing alterations and repairs",
    "basePrice": 75,
    "estimatedTime": 48,
    "icon": "✂️",
    "serviceType": "ALTERATIONS"
  }'
```

### Get Business Services
```bash
curl http://localhost:3000/api/services/{businessId}
```

## Error Scenarios to Test

| Scenario | Expected Behavior |
|----------|-------------------|
| Empty form submission | Error: "Please fill in all required fields" |
| Password < 6 chars | Error: "Password must be at least 6 characters" |
| Passwords don't match | Error: "Passwords do not match" |
| Duplicate phone | Error: "Phone number already registered" |
| No services selected | Error: "At least one service must be selected" |
| Invalid businessId | Error: "Business not found" |
| Missing required fields | 400 Bad Request with field list |

## Integration Checklist

- [ ] Database migrations run (Business, LaundryService models)
- [ ] Backend server starts without errors
- [ ] Frontend builds successfully (npm run build)
- [ ] `/auth/operator-signup` page loads
- [ ] Phone availability check works
- [ ] Signup creates User + Business + Token
- [ ] Redirect to service setup works
- [ ] Service templates display with icons
- [ ] Custom service form validates
- [ ] Service setup creates LaundryService records
- [ ] Services appear in operator dashboard
- [ ] Services can be edited/deleted

## Next Steps

1. **Testing**: Run full test suite (manual + automated)
2. **Styling**: Fine-tune UI/UX (colors, spacing, responsiveness)
3. **Mobile**: Test on mobile devices (WhatsApp integration focus)
4. **Security**: Add rate limiting to signup endpoint
5. **Email**: Add email verification (optional for MVP)
6. **Dashboard**: Build operator dashboard to manage services
7. **Linking**: Add homepage button to "Register Business"

## Known Issues & Limitations

- ⚠️ Email verification not implemented (optional for MVP)
- ⚠️ Phone number formatting not validated (accepts any format)
- ⚠️ No rate limiting on signup endpoint (add for prod)
- ⚠️ Services are not searchable/sortable yet
- ⚠️ Price validation is basic (no min/max checks)

## Success Metrics

✅ Operator can create account with business details  
✅ System validates phone uniqueness  
✅ Operator can select 1-5 service templates  
✅ Operator can add custom services  
✅ Services are persisted and retrievable  
✅ Operator is authenticated and redirected to dashboard  

---

**Status**: ✅ READY FOR TESTING  
**Last Updated**: March 15, 2026  
**Next milestone**: Dashboard implementation
