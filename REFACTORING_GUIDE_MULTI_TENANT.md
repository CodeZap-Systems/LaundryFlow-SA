# OPTION B: MULTI-TENANT ARCHITECTURE REFACTORING GUIDE

## 🔄 ARCHITECTURE COMPARISON

### Current Architecture (Single-Tenant)
```
LaundryFlow SA (Single Business)
├── Users (Customers, Admin, Drivers)
├── Orders (All orders for the one laundry service)
├── Drivers (Delivery personnel)
└── ApartmentComplexes (Optional bulk client management)
```

### Target Architecture (Multi-Tenant)
```
LaundryFlow Platform (Multiple Businesses)
├── Business (Root - LAUNDRY, CARWASH, HAIR_SALON, NAIL_SALON)
│   ├── Staff (Employees with roles, specialties)
│   ├── ServiceCategories (16 types per business)
│   ├── Services (Available services)
│   ├── Bookings (Replaces Orders)
│   ├── BookingServices (Junction: Booking + Service)
│   ├── ServiceAddOns (Additional services)
│   ├── BookingAddOns (Junction: Booking + AddOn)
│   ├── Clients (Customer profiles - replaces User)
│   ├── ClientProfiles (Extended client data)
│   ├── ConversationState (WhatsApp flow tracking)
│   ├── ConversationTemplate (Message templates)
│   └── Queues (Queue management with staff positions)
```

---

## 📊 MODEL MIGRATION PLAN

### Phase 1: Add Multi-Tenant Root Models (3-4 hours)

#### 1️⃣ Business Model (NEW)
```prisma
model Business {
  id                String      @id @default(cuid())
  name              String      @unique
  email             String      @unique
  phone             String
  businessType      String      @default("LAUNDRY") // LAUNDRY, CARWASH, HAIR_SALON, NAIL_SALON
  address           String
  city              String
  postalCode        String
  country           String      @default("South Africa")
  longitude         Float?
  latitude          Float?
  
  logo              String?
  description       String?
  operatingHours    Json?       // { monday: {open: "08:00", close: "18:00"}, ... }
  timezone          String      @default("Africa/Johannesburg")
  currency          String      @default("ZAR")
  
  // Settings
  isActive          Boolean     @default(true)
  isPremium         Boolean     @default(false)
  maxStaff          Int         @default(5)
  maxQueues         Int         @default(3)
  
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  
  // Relations
  staff             Staff[]
  clients           Client[]
  services          Service[]
  bookings          Booking[]
  queues            Queue[]
  conversationStates ConversationState[]
  
  @@map("businesses")
}
```

#### 2️⃣ Staff Model (NEW)
```prisma
model Staff {
  id                String      @id @default(cuid())
  businessId        String
  business          Business    @relation(fields: [businessId], references: [id], onDelete: Cascade)
  
  name              String
  email             String?     @unique
  phone             String
  role              String      @default("STAFF") // ADMIN, MANAGER, STAFF, STYLIST, DRIVER
  
  specialties       String[]    // ["NAILS", "HAIR", "SKINCARE"]
  skillLevel        String      @default("INTERMEDIATE") // BEGINNER, INTERMEDIATE, EXPERT
  rating            Float       @default(5.0)
  isAvailable       Boolean     @default(true)
  
  queuePosition     Int?        // Position in queue
  stationNumber     Int?        // Physical station/chair number
  
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  
  bookings          Booking[]
  queueEntries      Queue[]
  
  @@unique([businessId, email])
  @@map("staff")
}
```

#### 3️⃣ Client Model (NEW - replaces User for customers)
```prisma
model Client {
  id                String      @id @default(cuid())
  businessId        String
  business          Business    @relation(fields: [businessId], references: [id], onDelete: Cascade)
  
  firstName         String
  lastName          String
  email             String?
  phone             String      @unique
  
  profile           ClientProfile?
  loyaltyPoints     Int         @default(0)
  
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  
  bookings          Booking[]
  
  @@unique([businessId, phone])
  @@map("clients")
}
```

#### 4️⃣ ClientProfile Model (NEW)
```prisma
model ClientProfile {
  id                String      @id @default(cuid())
  clientId          String      @unique
  client            Client      @relation(fields: [clientId], references: [id], onDelete: Cascade)
  
  preferredName     String?
  preferredPhone    String?
  address           String?
  city              String?
  preferences       String[]    // ["EXPRESS_SERVICE", "TEXT_REMINDER"]
  allergies        String[]
  medicalNotes      String?
  
  lastServiceDate   DateTime?
  nextAppointmentDate DateTime?
  
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  
  @@map("client_profiles")
}
```

---

### Phase 2: Service & Booking Models (2-3 hours)

#### 5️⃣ Service Model (NEW)
```prisma
model Service {
  id                String      @id @default(cuid())
  businessId        String
  business          Business    @relation(fields: [businessId], references: [id], onDelete: Cascade)
  
  name              String      // "Hair Cut", "Manicure", "Wash & Fold"
  category          String      // "HAIRCUT", "MANICURE", "LAUNDRY_WASH"
  description       String?
  
  price             Decimal     @db.Decimal(10, 2)
  duration          Int         // Minutes
  color             String?     // For UI categorization
  icon              String?     // Service icon name
  
  isActive          Boolean     @default(true)
  requiresStaff     Boolean     @default(true)
  
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  
  bookingServices   BookingService[]
  
  @@unique([businessId, name])
  @@map("services")
}
```

#### 6️⃣ ServiceAddOn Model (NEW)
```prisma
model ServiceAddOn {
  id                String      @id @default(cuid())
  businessId        String
  business          Business    @relation(fields: [businessId], references: [id], onDelete: Cascade)
  
  name              String      // "Express Service", "Extended Time"
  description       String?
  price             Decimal     @db.Decimal(10, 2)
  
  isActive          Boolean     @default(true)
  
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  
  bookingAddOns     BookingAddOn[]
  
  @@map("service_addons")
}
```

#### 7️⃣ Booking Model (REPLACES Order)
```prisma
model Booking {
  id                String      @id @default(cuid())
  businessId        String
  business          Business    @relation(fields: [businessId], references: [id], onDelete: Cascade)
  
  clientId          String
  client            Client      @relation(fields: [clientId], references: [id], onDelete: Cascade)
  
  staffId           String?
  staff             Staff?      @relation(fields: [staffId], references: [id], onDelete: SetNull)
  
  appointmentDate   DateTime
  appointmentTime   String      // "14:30"
  duration          Int         // Total duration in minutes
  
  status            String      @default("PENDING") // PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED, NO_SHOW
  
  totalPrice        Decimal     @db.Decimal(10, 2)
  deposit           Decimal     @db.Decimal(10, 2) @default(0)
  paymentStatus     String      @default("PENDING") // PENDING, PAID, REFUNDED
  
  notes             String?
  conversationStateId String?
  
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  
  bookingServices   BookingService[]
  bookingAddOns     BookingAddOn[]
  conversationState ConversationState?
  queue             Queue?
  
  @@index([businessId])
  @@index([clientId])
  @@index([appointmentDate])
  @@map("bookings")
}
```

#### 8️⃣ BookingService Model (NEW - Junction)
```prisma
model BookingService {
  id                String      @id @default(cuid())
  bookingId         String
  booking           Booking     @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  
  serviceId         String
  service           Service     @relation(fields: [serviceId], references: [id], onDelete: Cascade)
  
  quantity          Int         @default(1)
  price             Decimal     @db.Decimal(10, 2) // Price at time of booking
  
  @@unique([bookingId, serviceId])
  @@map("booking_services")
}
```

#### 9️⃣ BookingAddOn Model (NEW - Junction)
```prisma
model BookingAddOn {
  id                String      @id @default(cuid())
  bookingId         String
  booking           Booking     @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  
  addOnId           String
  addOn             ServiceAddOn @relation(fields: [addOnId], references: [id], onDelete: Cascade)
  
  quantity          Int         @default(1)
  price             Decimal     @db.Decimal(10, 2)
  
  @@unique([bookingId, addOnId])
  @@map("booking_addons")
}
```

---

### Phase 3: Conversation & Queue Models (2 hours)

#### 🔟 ConversationState Model (NEW)
```prisma
model ConversationState {
  id                String      @id @default(cuid())
  businessId        String
  business          Business    @relation(fields: [businessId], references: [id], onDelete: Cascade)
  
  bookingId         String      @unique
  booking           Booking     @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  
  whatsappNumber    String
  conversationStatus String      @default("STARTED") // STARTED, AWAITING_SERVICE_SELECTION, AWAITING_TIME, CONFIRMED, COMPLETED
  
  messageHistory    Json?       // Array of messages exchanged
  lastMessageAt     DateTime?
  nextActiondue     DateTime?
  
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  
  @@index([businessId])
  @@map("conversation_states")
}
```

#### 1️⃣1️⃣ ConversationTemplate Model (NEW)
```prisma
model ConversationTemplate {
  id                String      @id @default(cuid())
  businessId        String
  business          Business    @relation(fields: [businessId], references: [id], onDelete: Cascade)
  
  name              String      // "greeting", "service_selection", "time_selection"
  content           String      // Template message (supports {variables})
  
  @@unique([businessId, name])
  @@map("conversation_templates")
}
```

#### 1️⃣2️⃣ Queue Model (NEW)
```prisma
model Queue {
  id                String      @id @default(cuid())
  businessId        String
  business          Business    @relation(fields: [businessId], references: [id], onDelete: Cascade)
  
  name              String      // "Queue 1", "Hair Station"
  staffId           String?
  staff             Staff?      @relation(fields: [staffId], references: [id], onDelete: SetNull)
  
  bookingId         String?
  booking           Booking?    @relation(fields: [bookingId], references: [id], onDelete: SetNull)
  
  queuePosition     Int         // Position in queue (1 = next)
  stationNumber     Int?        // Physical station number
  averageWaitTime   Int         @default(0) // minutes
  
  createdAt         DateTime    @default(now())
  
  @@index([businessId])
  @@map("queues")
}
```

---

### Phase 4: Configuration Models (1-2 hours)

#### 1️⃣3️⃣ LoyaltyConfig Model (NEW)
```prisma
model LoyaltyConfig {
  id                String      @id @default(cuid())
  businessId        String      @unique
  business          Business    @relation(fields: [businessId], references: [id], onDelete: Cascade)
  
  pointsPerRand     Float       @default(1.0)
  minPointsToRedeem Int         @default(100)
  pointsExpiryDays  Int         @default(365)
  
  isActive          Boolean     @default(true)
  
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  
  @@map("loyalty_configs")
}
```

#### 1️⃣4️⃣ NotificationConfig Model (NEW)
```prisma
model NotificationConfig {
  id                String      @id @default(cuid())
  businessId        String      @unique
  business          Business    @relation(fields: [businessId], references: [id], onDelete: Cascade)
  
  smtpHost          String?
  smtpPort          Int?
  smtpUser          String?
  smtpPassword      String?
  
  whatsappEnabled   Boolean     @default(true)
  emailEnabled      Boolean     @default(true)
  smsEnabled        Boolean     @default(true)
  pushEnabled       Boolean     @default(false)
  
  reminderBefore    Int         @default(60) // minutes
  
  createdAt         DateTime    @default(now())
  updatedAt         DateTime    @updatedAt
  
  @@map("notification_configs")
}
```

---

## 🔄 DATA MIGRATION STRATEGY

### Step 1: Backup Current Data
```bash
cp backend/prisma/dev.db backend/prisma/dev.db.backup
```

### Step 2: Create Intermediate Business Record
- Migrate current "single laundry" to Business record with type="LAUNDRY"
- Keep all original User, Order, Driver data temporarily

### Step 3: User → Staff/Client Mapping
```
Current User with role=ADMIN → Staff with role=ADMIN
Current User with role=DRIVER → Staff with role=DRIVER
Current User with role=CUSTOMER → Client
```

### Step 4: Order → Booking Mapping
```
Current Order → Booking
- customerId → clientId (update reference)
- OrderItems → BookingServices (new junction table)
- driverId → staffId (update reference)
```

### Step 5: Data Cleanup
- Deactivate old User records
- Keep historical data in read-only archive table

---

## 🛠️ REFACTORING ROADMAP

### Week 1: New Models (Days 1-3)
- [ ] Create 14 new database models
- [ ] Write migrations
- [ ] Create migration script for existing data

### Week 1: API Refactoring (Days 4-5)
- [ ] Create `/api/business/*` routes
- [ ] Create `/api/staff/*` routes (replaces part of `/api/users`)
- [ ] Create `/api/clients/*` routes (replaces customer part of `/api/users`)
- [ ] Create `/api/bookings/*` routes (replaces `/api/orders`)
- [ ] Create `/api/services/*` routes (new)

### Week 2: Frontend Refactoring (Days 6-10)
- [ ] Update admin dashboard (different hierarchy now)
- [ ] Update orders → bookings list page
- [ ] Update create booking form (different UIs per service type)
- [ ] Create staff management page (new)
- [ ] Create queue visualization (new)
- [ ] Create client profiles page (new)

### Week 2: Integration (Days 11-14)
- [ ] Update payment flows
- [ ] Update reporting/analytics
- [ ] Test all E2E flows
- [ ] Performance optimization

---

## 📈 EFFORT ESTIMATION

| Phase | Task | Effort | Risk |
|-------|------|--------|------|
| Phase 1 | Add 4 new models | 4 hours | Low |
| Phase 2 | Add 5 service models | 3 hours | Medium |
| Phase 3 | Add conversation + queue | 2 hours | Medium |
| Phase 4 | Add config models | 2 hours | Low |
| Migration | Data migration script | 2 hours | High |
| API Routes | Refactor/create routes | 10 hours | High |
| Frontend | Redesign pages | 12 hours | High |
| Testing | E2E testing | 4 hours | Medium |
| **TOTAL** | **Full refactoring** | **~39 hours** | **High** |

---

## ⚠️ RISKS & MITIGATION

### Risk 1: Breaking Existing Functionality
**Mitigation**: 
- Maintain backward compatibility during transition
- Run both old and new routes in parallel
- Keep original database backup

### Risk 2: Data Loss During Migration
**Mitigation**:
- Test migration script on backup copy first
- Create detailed audit trail of all mappings
- Verify row counts before/after

### Risk 3: Complex Booking Logic
**Mitigation**:
- Different workflows per business type (Laundry vs Hair Salon)
- Extensive unit testing for each workflow
- Clear documentation of business rules

### Risk 4: Timeline Delay
**Mitigation**:
- This is 39 hours of work (~1 week at full-time)
- Consider phased rollout per business type
- Stop current LaundryFlow MVP features during refactor

---

## ✅ RECOMMENDATION

**Option B is viable but requires significant effort.**

- ✅ **Pros of refactoring**:
  - Multi-business scalability
  - Supports 4 service types (Laundry, Carwash, Hair, Nails)
  - Professional appointment system
  - Queue management
  - Complex staff assignment

- ❌ **Cons of refactoring**:
  - 39 hours of development (1 week full-time)
  - Risk of breaking current LaundryFlow MVP
  - Incomplete integrations remain (PayFast, Sage, SMS/WhatsApp)
  - Delays launch timeline by 1-2 weeks

---

## 🎯 RECOMMENDATION

**Do NOT refactor now.** Here's why:

1. **MVP Already Complete** - LaundryFlow SA is production-ready at 90%
2. **Time Investment** - 39 hours is significant for uncertain ROI
3. **Current Scope Adequate** - Single-tenant laundry service works well
4. **Future Roadmap** - Refactor for multi-tenant as separate v2.0 project

**Better approach**:
- Launch LaundryFlow SA MVP now (single business)
- Get customer feedback and revenue
- Use v2.0 roadmap for multi-tenant in future

