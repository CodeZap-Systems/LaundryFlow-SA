# BeautyFlow Vertical - Complete Implementation Guide

> [!IMPORTANT]
> This document is an implementation guide reference.
> For current launch go/no-go and blockers, use `LAUNDRY_BEAUTY_FINAL_LAUNCH_BOARD.md`.

## Overview

The BeautyFlow vertical is a comprehensive appointment booking and stylist management system for beauty services. It includes real-time availability management, customer booking workflows, appointment lifecycle management, and review systems.

**Status**: ✅ **COMPLETE** - All features implemented and integrated

---

## Architecture Overview

### Technology Stack

- **Frontend**: React 18 + TypeScript, Next.js 14 App Router, Tailwind CSS, shadcn/ui
- **Backend**: Node.js/Express, Prisma ORM, SQLite (development)
- **Database**: 4 core tables (BeautyService, AvailabilitySlot, Appointment, BeautyProfile)
- **Maps**: Google Maps for location visualization (optional)

### Core Data Model

```
User (extends existing)
  ├── BeautyProfile
  │   ├── specialization: string
  │   ├── yearsExperience: number
  │   ├── rating: number
  │   └── bio: string
  └── AvailabilitySlot[] (one per weekly time slot)
      ├── dayOfWeek: 0-6
      ├── startTime: HH:MM
      └── endTime: HH:MM

BeautyService
  ├── id: string
  ├── name: string
  ├── description: string
  ├── basePrice: number
  ├── estimatedTime: number (in minutes)
  ├── category: string
  ├── isActive: boolean
  └── createdAt: timestamp

Appointment
  ├── id: string
  ├── customerId: string
  ├── stylistId: string
  ├── serviceId: string
  ├── appointmentDate: date
  ├── appointmentTime: HH:MM
  ├── duration: number
  ├── status: CONFIRMED|IN_PROGRESS|COMPLETED|CANCELLED
  ├── notes: string (optional)
  ├── customerRating: 1-5 (after completion)
  ├── customerFeedback: string (after completion)
  └── totalPrice: number
```

---

## Backend API Documentation

### Base URL

```
http://localhost:3000/api/beautyflow
```

### Authentication

All endpoints require Bearer token in Authorization header:

```
Authorization: Bearer <token>
```

### 1. Services Endpoints

#### Get All Services

```
GET /api/beautyflow/services
Query Parameters:
  - category: string (optional) - Filter by service category
  - search: string (optional) - Search by name or description

Response:
{
  "services": [
    {
      "id": "string",
      "name": "Haircut",
      "description": "Professional haircut",
      "basePrice": 2500,
      "estimatedTime": 30,
      "category": "Hair",
      "isActive": true,
      "createdAt": "2024-01-01T10:00:00Z"
    }
  ]
}
Status: 200
```

#### Get Services by Stylist

```
GET /api/beautyflow/services/:serviceId/stylists
Response:
{
  "stylists": [
    {
      "id": "string",
      "name": "John Stylist",
      "rating": 4.8,
      "yearsExperience": 5,
      "availableSlots": 12
    }
  ]
}
Status: 200
```

#### Create Service (Admin)

```
POST /api/beautyflow/services
Headers:
  Authorization: Bearer <admin-token>

Body:
{
  "name": "Manicure",
  "description": "Professional nail care",
  "basePrice": 1500,
  "estimatedTime": 45,
  "category": "Nails"
}

Response:
{
  "id": "string",
  "name": "Manicure",
  "description": "Professional nail care",
  "basePrice": 1500,
  "estimatedTime": 45,
  "category": "Nails",
  "isActive": true,
  "createdAt": "2024-01-01T10:00:00Z"
}
Status: 201
```

#### Update Service (Admin)

```
PATCH /api/beautyflow/services/:serviceId
Headers:
  Authorization: Bearer <admin-token>

Body:
{
  "name": "Updated Manicure",
  "basePrice": 1800,
  "isActive": true
}

Response: Updated service object
Status: 200
```

#### Delete Service (Admin)

```
DELETE /api/beautyflow/services/:serviceId
Headers:
  Authorization: Bearer <admin-token>

Status: 204
```

---

### 2. Stylist & Availability Endpoints

#### Get All Stylists

```
GET /api/beautyflow/stylists
Query Parameters:
  - specialization: string (optional)
  - minRating: number (optional)

Response:
{
  "stylists": [
    {
      "id": "string",
      "userId": "string",
      "name": "Sarah Stylist",
      "beautyProfile": {
        "specialization": "Hair & Color",
        "yearsExperience": 7,
        "rating": 4.9,
        "bio": "Expert colorist"
      },
      "availabilitySlots": [
        {
          "id": "string",
          "dayOfWeek": 1,
          "startTime": "09:00",
          "endTime": "17:00"
        }
      ]
    }
  ]
}
Status: 200
```

#### Get Stylist Details

```
GET /api/beautyflow/stylists/:stylistId
Response:
{
  "id": "string",
  "name": "Sarah Stylist",
  "beautyProfile": { /* ... */ },
  "availabilitySlots": [ /* ... */ ],
  "reviews": [
    {
      "id": "string",
      "rating": 5,
      "feedback": "Excellent work!",
      "customerName": "Jane Doe",
      "createdAt": "2024-01-01T10:00:00Z"
    }
  ]
}
Status: 200
```

#### Get/Set Stylist Availability

```
GET /api/beautyflow/stylists/:stylistId/availability
Response:
{
  "availability": [
    {
      "id": "string",
      "dayOfWeek": 1,
      "startTime": "09:00",
      "endTime": "17:00"
    }
  ]
}
Status: 200

POST /api/beautyflow/stylists/:stylistId/availability
Body:
{
  "dayOfWeek": 2,
  "startTime": "10:00",
  "endTime": "18:00"
}

Response: Created availability slot
Status: 201
```

#### Update Day Availability

```
PATCH /api/beautyflow/stylists/:stylistId/availability/:dayOfWeek
Body:
{
  "startTime": "09:00",
  "endTime": "15:00"
}

Response: Updated availability
Status: 200
```

#### Get Booked Slots for Date

```
GET /api/beautyflow/stylists/:stylistId/booked-slots
Query Parameters:
  - date: YYYY-MM-DD

Response:
{
  "bookedSlots": [
    "09:00-09:30",
    "10:00-10:30",
    "14:00-14:30"
  ]
}
Status: 200
```

#### Get Availability Summary

```
GET /api/beautyflow/stylists/:stylistId/availability-summary
Response:
{
  "summary": {
    "0": { "startTime": null, "endTime": null },
    "1": { "startTime": "09:00", "endTime": "17:00" },
    "2": { "startTime": "09:00", "endTime": "17:00" },
    ...
  }
}
Status: 200
```

---

### 3. Appointments Endpoints

#### Create Appointment

```
POST /api/beautyflow/appointments
Body:
{
  "serviceId": "service-123",
  "stylistId": "stylist-456",
  "appointmentDate": "2024-01-15",
  "appointmentTime": "14:00",
  "notes": "Blonde highlights requested"
}

Response:
{
  "id": "apt-789",
  "serviceId": "service-123",
  "stylistId": "stylist-456",
  "appointmentDate": "2024-01-15",
  "appointmentTime": "14:00",
  "duration": 60,
  "status": "CONFIRMED",
  "totalPrice": 2500,
  "createdAt": "2024-01-01T10:00:00Z"
}
Status: 201

Error Responses:
- 400: Stylist not available, time slot booked, service not found
- 401: Unauthorized
- 422: Invalid time format or past date
```

#### Get Appointments

```
GET /api/beautyflow/appointments
Query Parameters:
  - status: CONFIRMED|IN_PROGRESS|COMPLETED|CANCELLED (optional)
  - customerId: string (optional)
  - stylistId: string (optional)

Response:
{
  "appointments": [
    {
      "id": "apt-789",
      "customerId": "cust-123",
      "customer": { "name": "Jane Doe", "phone": "+263..." },
      "stylistId": "sty-456",
      "stylist": { "name": "Sarah", "specialization": "Hair" },
      "serviceId": "svc-111",
      "service": { "name": "Haircut", "basePrice": 2500 },
      "appointmentDate": "2024-01-15",
      "appointmentTime": "14:00",
      "status": "CONFIRMED",
      "totalPrice": 2500,
      "createdAt": "2024-01-01T10:00:00Z"
    }
  ]
}
Status: 200

Note: Response filtered by role:
- CUSTOMER: sees only own appointments
- STYLIST: sees only assigned appointments
- ADMIN: sees all appointments
```

#### Get Appointment Details

```
GET /api/beautyflow/appointments/:appointmentId
Response:
{
  "id": "apt-789",
  "customerId": "cust-123",
  "customer": { "id": "cust-123", "name": "Jane Doe", "phone": "..." },
  "stylistId": "sty-456",
  "stylist": { "name": "Sarah", "specialization": "Hair" },
  "serviceId": "svc-111",
  "service": { "name": "Haircut", "basePrice": 2500, "estimatedTime": 30 },
  "appointmentDate": "2024-01-15",
  "appointmentTime": "14:00",
  "duration": 30,
  "status": "CONFIRMED",
  "notes": "Blonde highlights",
  "customerRating": null,
  "customerFeedback": null,
  "totalPrice": 2500,
  "createdAt": "2024-01-01T10:00:00Z"
}
Status: 200
```

#### Update Appointment Status

```
PATCH /api/beautyflow/appointments/:appointmentId
Body:
{
  "status": "IN_PROGRESS"
}

Valid Status Transitions:
- CONFIRMED → IN_PROGRESS (stylist starts service)
- IN_PROGRESS → COMPLETED (service finished)
- CONFIRMED → CANCELLED (before service starts)

Response: Updated appointment object
Status: 200

Validation:
- Appointment must not be in past
- Can't cancel COMPLETED or CANCELLED appointments
- Can't move to IN_PROGRESS if not CONFIRMED
```

#### Add Appointment Review (after completion)

```
PATCH /api/beautyflow/appointments/:appointmentId
Body:
{
  "status": "COMPLETED",
  "customerRating": 5,
  "customerFeedback": "Amazing service! Highly recommended."
}

Requirements:
- Appointment must be COMPLETED
- Rating: 1-5 stars
- Feedback: optional string

Response: Updated appointment with review
Status: 200
```

#### Cancel Appointment

```
DELETE /api/beautyflow/appointments/:appointmentId
Requirements:
- Only CONFIRMED appointments can be cancelled
- Must be cancelled before appointment time

Response: null
Status: 204
```

#### Get Available Reschedule Times

```
GET /api/beautyflow/appointments/:appointmentId/reschedule-slots
Query Parameters:
  - newDate: YYYY-MM-DD (optional)

Response:
{
  "availableSlots": [
    "09:00",
    "09:30",
    "10:00",
    ...
  ]
}
Status: 200

Returns available 30-minute slots for the stylist on the given date
```

---

## Frontend Implementation

### Pages & Routes

#### 1. Dashboard

**Route**: `/beautyflow`
**Component**: `beautyflow/page.tsx`
**Features**:

- KPI Cards: Total stylists, Available today, Pending appointments, Monthly revenue
- Featured Stylists Grid: Top-rated stylists with quick book button
- Recent Appointments: Customer's upcoming appointments
- Quick Stats: Service metrics and performance

#### 2. Stylists Browsing

**Route**: `/beautyflow/stylists`
**Component**: `beautyflow/stylists/page.tsx`
**Features**:

- Searchable stylist directory
- Filter by specialization
- Rating display
- Years of experience
- Quick "View Profile" button
- Availability badge

#### 3. Stylist Detail Page

**Route**: `/beautyflow/stylists/[id]`
**Component**: `beautyflow/stylists/[id]/page.tsx`
**Features**:

- Complete stylist profile with photo (future)
- Rating and experience
- Working hours calendar (7-day view)
- Booking calendar with StylistCalendar component
- Customer reviews with ratings and feedback
- "Book Now" button
- Bio and specialization details

#### 4. Booking Wizard

**Route**: `/beautyflow/booking`
**Component**: `beautyflow/booking/page.tsx`
**Features**:

- 4-Step Booking Flow:
  1. Service Selection (with price display, duration)
  2. Stylist Selection (filtered for selected service)
  3. Date & Time Selection (calendar view, 30-min slots)
  4. Confirmation (price summary, notes, promo code)
- Real-time price calculation
- Promo code support
- Appointment notes
- Form validation at each step

#### 5. Appointments Management

**Route**: `/beautyflow/appointments`
**Component**: `beautyflow/appointments/page.tsx`
**Features**:

- Appointments list with search
- Status filtering (CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED)
- Wide table view with:
  - Appointment date/time
  - Stylist name
  - Service name
  - Status badge
  - Total price
- Click to view appointment details

#### 6. Appointment Details

**Route**: `/beautyflow/appointments/[id]`
**Component**: `beautyflow/appointments/[id]/page.tsx`
**Features**:

- Complete appointment information
- Customer details with contact info
- Stylist details with rating
- Service description
- Special notes
- Tabbed interface:
  - **Details**: Service info, notes, creation date
  - **Customer**: Full contact information
  - **Stylist**: Specialization, rating, experience
  - **Review**: (if completed) Rating and feedback display/input
- Status update buttons (Start Service, Mark Complete)
- Cancel appointment button

---

## Frontend Components

### StylistCalendar Component

**File**: `frontend/components/StylistCalendar.tsx`
**Exports**:

1. `StylistCalendar` - Read-only calendar for customers
   - Parameters: `stylistId`, `readOnly`
   - Features: 30-min slots, auto-refresh, availability display
2. `StylistAvailabilityManager` - Stylist schedule editor
   - Features: Week-based schedule management, toggle active days, set time ranges

### OrderReview Components (Reused)

**File**: `frontend/components/OrderReview.tsx`
**Exports**:

1. `OrderReviewComponent` - Write review form (used in appointments)
2. `ReviewDisplay` - Read-only review display (used in stylist profiles)

---

## Backend Services & Routes

### beautyflowServices.js

**File**: `backend/src/routes/beautyflowServices.js`
**Endpoints**:

- `GET /api/beautyflow/services` - List all services with filtering
- `POST /api/beautyflow/services` - Create service (admin)
- `GET /api/beautyflow/services/:id/stylists` - Get stylists offering service
- `PATCH /api/beautyflow/services/:id` - Update service (admin)
- `DELETE /api/beautyflow/services/:id` - Delete service (admin)

### beautyflowStylistAvailability.js

**File**: `backend/src/routes/beautyflowStylistAvailability.js`
**Endpoints**:

- `GET /api/beautyflow/stylists/:stylistId/availability` - Get weekly availability
- `POST /api/beautyflow/stylists/:stylistId/availability` - Add availability slot
- `PATCH /api/beautyflow/stylists/:stylistId/availability/:dayOfWeek` - Update day
- `GET /api/beautyflow/stylists/:stylistId/booked-slots` - Get booked times
- `GET /api/beautyflow/stylists/:stylistId/availability-summary` - Weekly summary

### beautyflowAppointments.js

**File**: `backend/src/routes/beautyflowAppointments.js`
**Endpoints**:

- `POST /api/beautyflow/appointments` - Create appointment
- `GET /api/beautyflow/appointments` - List appointments (role-aware)
- `GET /api/beautyflow/appointments/:id` - Get appointment details
- `PATCH /api/beautyflow/appointments/:id` - Update status/review
- `DELETE /api/beautyflow/appointments/:id` - Cancel appointment
- `GET /api/beautyflow/appointments/:id/reschedule-slots` - Get rescheduling options

---

## Database Setup & Migrations

### Required Tables

1. **BeautyService** - Service catalog
2. **AvailabilitySlot** - Stylist weekly schedule
3. **Appointment** - Booking records
4. **BeautyProfile** - Stylist profiles

### Prisma Schema Additions

```prisma
model BeautyService {
  id                String      @id @default(cuid())
  name              String
  description       String?
  basePrice         Float
  estimatedTime     Int
  category          String?
  isActive          Boolean     @default(true)
  appointments      Appointment[]
  createdAt         DateTime    @default(now())
}

model AvailabilitySlot {
  id                String      @id @default(cuid())
  stylistId         String
  dayOfWeek         Int         // 0-6 (Sunday-Saturday)
  startTime         String      // HH:MM format
  endTime           String      // HH:MM format
  stylist           BeautyProfile @relation(fields: [stylistId], references: [id])
  createdAt         DateTime    @default(now())

  @@unique([stylistId, dayOfWeek])
}

model Appointment {
  id                String      @id @default(cuid())
  customerId        String
  stylistId         String
  serviceId         String
  appointmentDate   DateTime
  appointmentTime   String      // HH:MM format
  duration          Int
  status            String      // CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED
  notes             String?
  totalPrice        Float
  customerRating    Int?
  customerFeedback  String?

  service           BeautyService @relation(fields: [serviceId], references: [id])
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
}

model BeautyProfile {
  id                String      @id @default(cuid())
  userId            String      @unique
  specialization    String
  yearsExperience   Int?
  rating            Float       @default(0)
  bio               String?
  availabilitySlots AvailabilitySlot[]
  appointments      Appointment[]
  user              User        @relation(fields: [userId], references: [id])
}
```

### Running Migrations

```bash
cd backend
npx prisma migrate dev --name "add_beauty_tables"
npx prisma db seed
```

---

## Testing Checklist

### Backend API Testing

#### Services

- [ ] GET all services returns list
- [ ] Create service with admin token
- [ ] Update service pricing
- [ ] Delete service removes from listings
- [ ] Get stylists by service (filtered results)

#### Stylists & Availability

- [ ] Get all stylists returns profiles
- [ ] Set stylist availability for each day
- [ ] Query booked slots on specific date
- [ ] Update existing availability
- [ ] Availability summary shows all 7 days

#### Appointments

- [ ] Create appointment with available stylist
- [ ] Prevent booking conflicting times
- [ ] List appointments filtered by customer
- [ ] Update appointment to IN_PROGRESS
- [ ] Mark appointment COMPLETED
- [ ] Add rating and feedback after completion
- [ ] Cancel CONFIRMED appointment
- [ ] Prevent canceling COMPLETED appointment
- [ ] Get reschedule slots for appointment

### Frontend User Flows

#### Customer Journey

- [ ] Browse stylists by specialization
- [ ] View stylist detailed profile
- [ ] Complete 4-step booking wizard
- [ ] See confirmation with total price
- [ ] View upcoming appointments
- [ ] Cancel appointment (if within time window)
- [ ] Leave review after completion

#### Stylist Journey

- [ ] Set weekly availability schedule
- [ ] View assigned appointments
- [ ] Update appointment status (start → complete)
- [ ] View customer feedback and ratings

#### Admin Journey

- [ ] Create new beauty services
- [ ] Update service pricing/duration
- [ ] View all appointments across system
- [ ] View revenue metrics by stylist
- [ ] Manage stylist profiles

---

## Configuration Files

### Environment Variables

```
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=<your-api-key>
```

### server.js Integration

```javascript
// Required imports
const beautyflowServices = require("./src/routes/beautyflowServices");
const beautyflowStylistAvailability = require("./src/routes/beautyflowStylistAvailability");
const beautyflowAppointments = require("./src/routes/beautyflowAppointments");

// Route registration
app.use("/api/beautyflow/services", beautyflowServices);
app.use("/api/beautyflow/stylists", beautyflowStylistAvailability);
app.use("/api/beautyflow/appointments", beautyflowAppointments);
```

---

## Performance Metrics

### API Response Times (Target)

- Service listings: < 200ms
- Stylist availability: < 300ms
- Create appointment: < 500ms (includes conflict check)
- Appointment list: < 400ms (with filtering)

### Database Optimization

- Indexes on: `appointmentDate`, `stylistId`, `status`, `customerId`
- Pagination recommended for large appointment lists

---

## Common Issues & Troubleshooting

### Issue: Time Slot Not Showing as Available

**Solution**: Verify stylist has availability set for that day via `GET /stylists/:id/availability-summary`

### Issue: Appointment Creation Fails with 400

**Solution**: Check error message for:

- `stylist_not_available` - Stylist doesn't have availability
- `time_slot_booked` - Time is already taken
- `invalid_time` - Time format is not HH:MM
- `service_not_found` - Service ID doesn't exist

### Issue: Frontend not showing appointments

**Solution**: Verify user token is valid and role is set in localStorage

### Issue: Calendar not displaying in booking wizard

**Solution**: Ensure `StylistCalendar` component is properly imported and `readOnly={false}` for booking

---

## Future Enhancements

1. **Payment Integration**
   - Stripe/PayPal integration
   - Online payment for appointments
   - Refund handling for cancellations

2. **SMS/Email Notifications**
   - Appointment confirmation via SMS
   - Reminder messages 24hrs before
   - Cancellation notifications

3. **Image Gallery**
   - Before/after photos for services
   - Stylist portfolio images
   - Service showcase

4. **Advanced Availability**
   - Break times and lunch management
   - Stylist vacation/leave periods
   - Buffer time between appointments

5. **Analytics Dashboard**
   - Revenue tracking by stylist
   - Service popularity metrics
   - Customer retention rates
   - Appointment no-show tracking

6. **Review Moderation**
   - Admin approval of reviews
   - Response from stylists
   - Review aggregation and trending

---

## Support & Documentation

For implementation questions or issues, refer to:

- [API Documentation Above](#backend-api-documentation)
- Complete working examples in test files
- Component source code comments

---

**Status**: ✅ **COMPLETE**
**Last Updated**: 2024-01-15
**Version**: 1.0.0
