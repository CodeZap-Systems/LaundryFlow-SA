/\*\*

- LaundryFlow MVP Mode Configuration & Documentation
- ============================================================
-
- STATUS: MVP MODE ACTIVE - Only LaundryFlow core is enabled
-
- This system uses feature flags to freeze/enable verticals without
- deleting code. This allows for future re-enablement when ready.
  \*/

// ============================================================
// CURRENT MVP CONFIGURATION
// ============================================================

MVP_CONFIGURATION = {
mode: "MVP",
active_vertical: "LaundryFlow",
date_activated: "2026-03-15",

enabled_features: [
"Orders Management (CRUD)",
"Customer Management",
"Driver Management & Assignment",
"Bulk/Complex Pickup",
"Loyalty Points System",
"Promo Codes",
"Basic Reporting",
"Admin Dashboard",
],

frozen_verticals: [
"BeautyFlow", // Appointments, Stylists, Services
"ServiceFlow", // General service jobs
"WashFlow", // Car wash bay management
 "EstateFlow", // Property & Real Estate
],

frozen_features: [
"Real-time Driver Tracking",
"WhatsApp Notifications",
"Sage Accounting Sync",
"PayFast Payment Processing",
"Advanced Analytics",
],
};

// ============================================================
// FEATURE FLAGS CONFIGURATION FILES
// ============================================================

CONFIGURATION_FILES = [
{
file: "frontend/lib/featureFlags.ts",
purpose: "Controls which UI pages and features are visible",
update: "Change enabled: true/false for verticals",
},
{
file: "backend/config/featureFlags.ts",
purpose: "Controls which API routes and services are active",
update: "Change FEATURE_FLAGS object to enable/disable",
},
];

// ============================================================
// HOW TO RE-ENABLE A FROZEN VERTICAL
// ============================================================

REACTIVATION_STEPS = {
example: "How to re-enable BeautyFlow",

step1: {
file: "frontend/lib/featureFlags.ts",
change: "beautyflow.enabled = true",
result: "BeautyFlow menu appears in navigation",
},

step2: {
file: "backend/config/featureFlags.ts",
change: "BEAUTY_FLOW.enabled = true",
result: "BeautyFlow API endpoints become active",
},

step3: {
file: "backend/prisma/schema.prisma",
change: "Uncomment BeautyStylist, BeautyService, BeautyAppointment models",
result: "Database schema supports BeautyFlow data",
},

step4: "Run: npx prisma migrate dev",
step5: "Rebuild and restart both frontend & backend",
};

// ============================================================
// CODEBASE STRUCTURE: WHAT'S FROZEN VS ACTIVE
// ============================================================

CODEBASE_STATUS = {

// ACTIVE - Fully operational
ACTIVE: {
"backend/src/routes/orders.ts": "✅ Active",
"backend/src/controllers/orders.ts": "✅ Active",
"backend/src/controllers/customers.ts": "✅ Active",
"backend/src/controllers/drivers.ts": "✅ Active",
"backend/src/controllers/loyalty.ts": "✅ Active",
"backend/src/controllers/reports.ts": "✅ Active",
"frontend/app/orders/": "✅ Active",
"frontend/app/customers/": "✅ Active",
"frontend/app/drivers/": "✅ Active",
"frontend/app/loyalty/": "✅ Active",
"frontend/app/reports/": "✅ Active",
},

// FROZEN but NOT DELETED - Can be re-enabled
FROZEN: {
"backend/src/routes/beautyflow*.ts": "❌ Frozen (code exists)",
"backend/src/routes/serviceflow.ts": "❌ Frozen (code exists)",
"backend/src/routes/washflow.ts": "❌ Frozen (code exists)",
"backend/src/routes/estateflow.ts": "❌ Frozen (code exists)",
"backend/src/controllers/beautyflow*.ts": "❌ Frozen (code exists)",
"backend/src/controllers/serviceflow.ts": "❌ Frozen (code exists)",
"backend/src/controllers/washflow.ts": "❌ Frozen (code exists)",
"backend/src/controllers/estateflow.ts": "❌ Frozen (code exists)",
"frontend/app/beautyflow/": "❌ Frozen (pages exist)",
"frontend/app/serviceflow/": "❌ Frozen (pages exist)",
"frontend/app/washflow/": "❌ Frozen (pages exist)",
"frontend/app/estateflow/": "❌ Frozen (pages exist)",
},

// SHARED - Used by all verticals
SHARED: {
"backend/src/middleware/": "✅ Active (used by all)",
"backend/src/services/": "✅ Conditional (depends on flags)",
"backend/prisma/schema.prisma": "✅ Active (full schema in place)",
"frontend/lib/api.ts": "✅ Active (conditional API calls)",
"frontend/components/": "✅ Active (reusable for all)",
},
};

// ============================================================
// DEPLOYING MVP: WHAT GETS DEPLOYED?
// ============================================================

DEPLOYMENT_CHECKLIST = {
frontend_build: "✅ npm run build (includes all code, flags disable UI)",
backend_setup: "✅ All files deployed (feature flags disable routes)",
database: "✅ Full schema deployed (frozen models just unused)",
environment_vars: [
"NEXT_API_URL",
"JWT_SECRET",
"DATABASE_URL",
"MVP_MODE=true", // ✨ MVP MODE FLAG
],
};

// ============================================================
// TIP: Why This Approach?
// ============================================================

BENEFITS = [
"✅ No code deletion - easy to restore features later",
"✅ Clean UI - only LaundryFlow navigation shown",
"✅ Fast shipping - MVP mode ready to deploy today",
"✅ Scalable - enable each vertical independently when ready",
"✅ Development - all code stays for future work",
"✅ Testing - can test frozen features locally by toggling flags",
];

// ============================================================
// NEXT STEPS TO PRODUCTION
// ============================================================

PRODUCTION_CHECKLIST = [
"[ ] Set MVP_MODE environment variable to 'true'",
"[ ] Verify feature flags in frontend/lib/featureFlags.ts",
"[ ] Create backend feature flags config file",
"[ ] Database: Run migrations (npx prisma migrate deploy)",
"[ ] Backend: Start with: npm start",
"[ ] Frontend: Start with: npm run build && npm start",
"[ ] Test LaundryFlow orders flow end-to-end",
"[ ] Disable real API calls (mock Sage, PayFast, WhatsApp)",
"[ ] Verify no other verticals appear in nav",
"[ ] Deploy to staging for user testing",
];

// ============================================================
// GIT BRANCH: MVP Branch Auto-Generated
// ============================================================

GIT_INSTRUCTIONS = {
current_branch: "main (with MVP feature flags)",
create_mvp_branch: "git checkout -b mvp/laundryflow-only",
note: "Feature flags kept in code for easy toggling",
future_expansion: "When ready for next vertical, toggle flags and push to feature branches",
};

export default MVP_CONFIGURATION;
