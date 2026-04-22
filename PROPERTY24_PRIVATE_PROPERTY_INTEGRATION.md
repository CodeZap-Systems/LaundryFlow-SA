# Property24 & Private Property API Integration Guide

**Status**: ✅ **IMPLEMENTED**  
**Date**: March 15, 2026  
**Vertical**: EstateFlow

---

## Overview

EstateFlow now integrates with two major South African real estate portals:

1. **Property24** - South Africa's largest property portal
2. **Private Property** - Major competitor portal with wide market reach

This integration enables:

- 🔍 **Search & Discovery**: Search properties on both portals directly from LaundryFlow
- 🔄 **Two-Way Sync**: Automatically sync properties between portals and local database
- 👥 **Lead Management**: Capture and track inquiries from both portals
- 📊 **Unified Dashboard**: Manage all properties from one system
- 💼 **Portal Updates**: Update property status and details on both portals from LaundryFlow

---

## Architecture

### Service Layer

#### `property24Service.js`

- Core integration with Property24 API
- 8 main functions:
  - `searchProperties(filters)` - Search properties with filters
  - `getPropertyDetails(propertyId)` - Get detailed property info
  - `syncPropertyToDatabase(property24Data, agentId)` - Sync single property
  - `syncAgentProperties(agentId, searchFilters)` - Bulk sync properties
  - `getPropertyLeads(propertyId)` - Get property leads/inquiries
  - `syncPropertyLeads(laundryflowPropertyId, property24PropertyId)` - Sync leads to database
  - `publishListingToProperty24(laundryflowPropertyId)` - Update property on portal

#### `privatePropertyService.js`

- Core integration with Private Property API
- 9 main functions:
  - `searchProperties(filters)` - Search listings
  - `getPropertyDetails(listingId)` - Get listing details
  - `syncPropertyToDatabase(privatePropertyData, agentId)` - Sync single listing
  - `syncAgentProperties(agentId, searchFilters)` - Bulk sync listings
  - `getPropertyInquiries(listingId)` - Get inquiries/leads
  - `syncPropertyInquiries(laundryflowPropertyId, privatePropertyListingId)` - Sync inquiries
  - `updateListingStatus(laundryflowPropertyId, status)` - Update listing status
  - `getAgentProfile(agentEmail)` - Get agent profile

### Controller Layer

#### `estateflowController.js`

HTTP endpoints for property and lead management:

- `searchProperty24()` - Search Property24
- `searchPrivateProperty()` - Search Private Property
- `syncProperty24Properties()` - Sync Property24 to database
- `syncPrivatePropertyListings()` - Sync Private Property to database
- `syncAllPortals()` - Sync both portals in parallel
- `syncPropertyLeads()` - Sync leads from portal
- `listProperties()` - List all properties with filters
- `getProperty()` - Get property details
- `updatePropertyStatus()` - Update status on property and portals
- `listLeads()` - List leads with filters
- `contactLead()` - Mark lead as contacted

### Route Layer

#### `routes/estateflow.js`

REST API endpoints grouped by functionality:

- Property search endpoints
- Portal sync endpoints
- Multi-portal sync
- Property management endpoints
- Lead management endpoints

---

## Setup Instructions

### 1. Environment Variables

Add these to your `.env` file:

```env
# Property24 API Configuration
PROPERTY24_BASE_URL=https://api.property24.com/v1
PROPERTY24_API_KEY=your_property24_api_key_here

# Private Property API Configuration
PRIVATE_PROPERTY_BASE_URL=https://api.privateproperty.com.za/v1
PRIVATE_PROPERTY_API_KEY=your_private_property_api_key_here
```

### 2. Get API Keys

#### Property24

1. Go to [Property24 Developer Portal](https://developer.property24.com)
2. Sign up for a developer account
3. Create a new application
4. Generate API credentials
5. Copy your API key to `.env`

#### Private Property

1. Go to [Private Property Partner Program](https://partners.privateproperty.com.za)
2. Register as a partner/developer
3. Request API access
4. Receive API credentials
5. Copy your API key to `.env`

### 3. Database Migration

Run Prisma migration to add portal tracking fields:

```bash
cd backend
npx prisma migrate dev --name add_property_portal_fields
```

This creates/updates:

- `property24Id` - Property24 portal ID
- `property24LastSyncedAt` - Last sync timestamp
- `property24ListingUrl` - Direct link to Property24 listing
- `privatePropertyId` - Private Property portal ID
- `privatePropertyLastSyncedAt` - Last sync timestamp
- `privatePropertyListingUrl` - Direct link to Private Property listing
- `propertySource` - Portal source (PROPERTY24, PRIVATE_PROPERTY, or MANUAL)
- `property24LeadId` - Property24 lead ID
- `privatePropertyInquiryId` - Private Property inquiry ID

---

## API Endpoints

### Search Endpoints

#### Search Property24

```
POST /api/estateflow/properties/search-property24
Content-Type: application/json
Authorization: Bearer {token}

{
  "keyword": "Johannesburg",
  "propertyType": "APARTMENT",
  "minPrice": 500000,
  "maxPrice": 2000000,
  "minBedrooms": 2,
  "city": "Johannesburg",
  "page": 1,
  "pageSize": 20
}

Response:
{
  "success": true,
  "message": "Found 45 properties on Property24",
  "data": {
    "results": [...],
    "totalCount": 45,
    "page": 1,
    "pageSize": 20
  }
}
```

#### Search Private Property

```
POST /api/estateflow/properties/search-private-property
Content-Type: application/json
Authorization: Bearer {token}

{
  "keyword": "Cape Town",
  "propertyType": "HOUSE",
  "minPrice": 1000000,
  "maxPrice": 5000000,
  "city": "Cape Town",
  "page": 1,
  "pageSize": 20
}

Response:
{
  "success": true,
  "message": "Found 32 properties on Private Property",
  "data": { ... }
}
```

### Sync Endpoints

#### Sync Property24 Properties

```
POST /api/estateflow/sync/property24
Content-Type: application/json
Authorization: Bearer {token}

{
  "agentId": "agent123",
  "filters": {
    "city": "Johannesburg",
    "propertyType": "APARTMENT"
  }
}

Response:
{
  "success": true,
  "message": "Property24 sync complete",
  "data": {
    "synced": 12,
    "updated": 3,
    "errors": 0,
    "total": 15
  }
}
```

#### Sync Private Property Listings

```
POST /api/estateflow/sync/private-property
Content-Type: application/json
Authorization: Bearer {token}

{
  "agentId": "agent123",
  "filters": {
    "city": "Cape Town",
    "propertyType": "HOUSE"
  }
}

Response: { ... }
```

#### Sync Both Portals (Parallel)

```
POST /api/estateflow/sync/all-portals
Content-Type: application/json
Authorization: Bearer {token}

{
  "agentId": "agent123",
  "filters": {
    "property24": { "city": "Johannesburg" },
    "privateProperty": { "city": "Cape Town" }
  }
}

Response:
{
  "success": true,
  "message": "Portal sync complete",
  "data": {
    "property24": {
      "synced": 12,
      "updated": 3,
      "errors": 0,
      "total": 15
    },
    "privateProperty": {
      "synced": 8,
      "updated": 2,
      "errors": 0,
      "total": 10
    }
  }
}
```

#### Sync Property Leads

```
POST /api/estateflow/sync/property-leads
Content-Type: application/json
Authorization: Bearer {token}

{
  "propertyId": "property123",
  "portal": "PROPERTY24"  // or "PRIVATE_PROPERTY"
}

Response:
{
  "success": true,
  "message": "Leads synced for property",
  "data": {
    "synced": 5,
    "errors": 0
  }
}
```

### Property Management Endpoints

#### List Properties

```
GET /api/estateflow/properties?agentId=agent123&status=AVAILABLE&source=PROPERTY24&page=1&pageSize=20
Authorization: Bearer {token}

Response:
{
  "success": true,
  "data": [
    {
      "id": "prop1",
      "address": "123 Main St",
      "city": "Johannesburg",
      "price": 1500000,
      "status": "AVAILABLE",
      "propertySource": "PROPERTY24",
      "property24Id": "p24-123",
      "privatePropertyId": null,
      "agent": { ... },
      "leads": [ ... ]
    }
  ],
  "pagination": {
    "total": 85,
    "page": 1,
    "pageSize": 20,
    "totalPages": 5
  }
}
```

#### Get Property Details

```
GET /api/estateflow/properties/prop1
Authorization: Bearer {token}

Response:
{
  "success": true,
  "data": {
    "id": "prop1",
    "address": "123 Main St",
    "city": "Johannesburg",
    "bedrooms": 3,
    "bathrooms": 2,
    "size": 150,
    "price": 1500000,
    "description": "Beautiful apartment with modern finishes",
    "status": "AVAILABLE",
    "propertySource": "PROPERTY24",
    "property24Id": "p24-123",
    "property24ListingUrl": "https://property24.com/...",
    "property24LastSyncedAt": "2026-03-15T10:30:00Z",
    "agent": { ... },
    "leads": [
      {
        "id": "lead1",
        "customerName": "John Doe",
        "customerEmail": "john@example.com",
        "status": "NEW",
        "source": "PROPERTY24"
      }
    ],
    "applications": [ ... ]
  }
}
```

#### Update Property Status

```
PATCH /api/estateflow/properties/prop1/status
Content-Type: application/json
Authorization: Bearer {token}

{
  "status": "SOLD"
}

Response:
{
  "success": true,
  "message": "Property status updated",
  "data": {
    "id": "prop1",
    "status": "SOLD",
    ...
  },
  "errors": []  // Will show errors if portal updates failed
}
```

### Lead Management Endpoints

#### List Leads

```
GET /api/estateflow/leads?propertyId=prop1&source=PROPERTY24&status=NEW&page=1&pageSize=20
Authorization: Bearer {token}

Response:
{
  "success": true,
  "data": [
    {
      "id": "lead1",
      "customerName": "John Doe",
      "customerEmail": "john@example.com",
      "customerPhone": "+27123456789",
      "status": "NEW",
      "source": "PROPERTY24",
      "scoreValue": 0,
      "property": { ... }
    }
  ],
  "pagination": { ... }
}
```

#### Mark Lead as Contacted

```
POST /api/estateflow/leads/lead1/contact
Content-Type: application/json
Authorization: Bearer {token}

{
  "notes": "Interested in viewing property next week"
}

Response:
{
  "success": true,
  "message": "Lead marked as contacted",
  "data": {
    "id": "lead1",
    "status": "CONTACTED",
    "lastContacted": "2026-03-15T14:30:00Z",
    "notes": "Interested in viewing property next week"
  }
}
```

---

## Data Flow Diagrams

### Property Sync Flow

```
User searches Property24 via LaundryFlow
                    ↓
Property24Service.searchProperties()
                    ↓
Returns matching properties from Property24 API
                    ↓
User clicks "Sync" to import properties
                    ↓
Property24Service.syncAgentProperties()
                    ↓
For each property:
  - Check if already synced (property24Id check)
  - Create or update in local database
  - Store property24Id, property24ListingUrl, etc.
                    ↓
Properties now available in LaundryFlow
                    ↓
Agent can manage leads, update status, etc.
```

### Lead Sync Flow

```
Property24 receives inquiries from buyers
                    ↓
Agent clicks "Sync Leads" for property
                    ↓
Property24Service.getPropertyLeads()
                    ↓
Returns all leads/inquiries for property24Id
                    ↓
Property24Service.syncPropertyLeads()
                    ↓
For each lead:
  - Check if already synced (email check)
  - Create PropertyLead record
  - Store property24LeadId reference
                    ↓
Leads available in LaundryFlow
                    ↓
Agent can follow up: contactLead()
```

### Status Update Flow

```
Agent changes property status in LaundryFlow
(AVAILABLE → SOLD/RENTED)
                    ↓
estateflowController.updatePropertyStatus()
                    ↓
Update locally in database
                    ↓
If property.property24Id exists:
  - Call property24Service.publishListingToProperty24()
  - Update Property24 listing status

If property.privatePropertyId exists:
  - Call privatePropertyService.updateListingStatus()
  - Update Private Property listing status
                    ↓
Status synced on both portals
                    ↓
User sees confirmation with any errors
```

---

## Sync Strategy

### Recommended Sync Schedule

```javascript
// In scheduler.js or cron job:

// Daily portal sync at 2 AM (refresh all properties)
0 2 * * * syncAllPortals()

// Every 4 hours - sync leads for active properties
0 */4 * * * syncAllPropertyLeads()

// On demand - triggered by user action
POST /api/estateflow/sync/all-portals
```

### Implementation

```javascript
// backend/src/scheduler.js

const cron = require("node-cron");
const estateflowService = require("./services/estateflowService");

// Daily Property24 & Private Property Sync
cron.schedule("0 2 * * *", async () => {
  console.log("🔄 Starting daily portal sync...");
  try {
    // Get all agents
    const agents = await prisma.user.findMany({
      where: { role: "ADMIN" }, // Or add AGENT role
    });

    for (const agent of agents) {
      await estateflowService.syncAllPortals(agent.id);
    }

    console.log("✅ Daily portal sync complete");
  } catch (error) {
    console.error("❌ Portal sync failed:", error);
  }
});

// Hourly lead sync
cron.schedule("0 * * * *", async () => {
  console.log("🔄 Starting lead sync...");
  // Sync all property leads
});
```

---

## Data Model Integration

### Property Model Additions

```prisma
model Property {
  // ... existing fields ...

  // Portal Integration
  propertySource      String?              // PROPERTY24, PRIVATE_PROPERTY, MANUAL
  property24Id        String?  @unique     // Portal ID
  property24LastSyncedAt DateTime?         // Last sync time
  property24ListingUrl String?             // Portal URL
  privatePropertyId   String?  @unique     // Portal ID
  privatePropertyLastSyncedAt DateTime?    // Last sync time
  privatePropertyListingUrl String?        // Portal URL
}
```

### PropertyLead Model Additions

```prisma
model PropertyLead {
  // ... existing fields ...

  // Portal Integration
  property24LeadId           String?  // Property24 lead ID
  privatePropertyInquiryId   String?  // Private Property inquiry ID
}
```

---

## Error Handling

### API Errors

**Property24 Errors:**

- **401**: Authentication failed - Check PROPERTY24_API_KEY
- **429**: Rate limit exceeded - Wait before retrying
- **404**: Property not found - Property may have been delisted
- **500**: Server error - Retry with exponential backoff

**Private Property Errors:**

- **401**: Authentication failed - Check PRIVATE_PROPERTY_API_KEY
- **429**: Rate limit exceeded - Wait before retrying
- **404**: Listing not found - Listing may have been delisted
- **500**: Server error - Retry with exponential backoff

### Sync Errors

Service return error counts:

```javascript
{
  synced: 12,
  updated: 3,
  errors: 1,  // Individual syncs that failed
  total: 16
}
```

Check logs for specific error details.

---

## Best Practices

### ✅ DO

- ✅ Sync properties periodically (daily recommended)
- ✅ Update property status on portals when changed locally
- ✅ Sync leads regularly to capture inquiries
- ✅ Use property source filters to organize portfolio
- ✅ Archive properties when SOLD/RENTED
- ✅ Monitor sync errors in logs

### ❌ DON'T

- ❌ Sync portals more than hourly (respect rate limits)
- ❌ Delete synced properties (they may re-appear in sync)
- ❌ Manually edit property24Id or privatePropertyId
- ❌ Assume lead de-duplication handles all cases
- ❌ Ignore API authentication errors

---

## Testing

### Manual Testing

```bash
# 1. Search Property24
curl -X POST http://localhost:3000/api/estateflow/properties/search-property24 \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"keyword":"Johannesburg","minPrice":500000,"maxPrice":2000000}'

# 2. Sync properties from Property24
curl -X POST http://localhost:3000/api/estateflow/sync/property24 \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"agentId":"agent123"}'

# 3. List synced properties
curl -X GET http://localhost:3000/api/estateflow/properties?source=PROPERTY24 \
  -H "Authorization: Bearer {token}"

# 4. Sync leads for property
curl -X POST http://localhost:3000/api/estateflow/sync/property-leads \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"propertyId":"prop1","portal":"PROPERTY24"}'
```

### Load Testing

For high-volume syncing, test rate limits:

```bash
# Test sync endpoints with multiple concurrent requests
# Property24 and Private Property have rate limits
# Default: Usually 100-1000 requests/hour
```

---

## Performance Optimization

### Caching Strategy

```javascript
// Cache property search results for 1 hour
// Cache lead list for 30 minutes
// Invalidate on sync

const cache = new Map();

const getCachedSearch = (key) => {
  const item = cache.get(key);
  if (item && Date.now() - item.timestamp < 3600000) {
    return item.data;
  }
  return null;
};
```

### Batch Operations

```javascript
// Sync multiple properties in parallel
Promise.all(
  properties.map((p) => property24Service.syncPropertyToDatabase(p, agentId)),
);

// Limit concurrency to respect API rate limits
const pLimit = require("p-limit");
const limit = pLimit(5); // 5 concurrent requests

const results = await Promise.all(
  properties.map((p) =>
    limit(() => property24Service.syncPropertyToDatabase(p, agentId)),
  ),
);
```

---

## Troubleshooting

### API Key Not Working

**Issue**: 401 Unauthorized or 403 Forbidden  
**Solution**:

1. Verify API key in environment variables
2. Check API key is not expired
3. Confirm key has correct permissions
4. Regenerate key if needed

### Missing Properties After Sync

**Issue**: Search finds properties but sync returns 0 synced  
**Solution**:

1. Check agent ID is correct
2. Verify properties don't already exist
3. Review error count in response
4. Check logs for sync errors

### Leads Not Syncing

**Issue**: Property has inquiries on portal but none in LaundryFlow  
**Solution**:

1. Run manual lead sync via endpoint
2. Verify property24Id/privatePropertyId is set
3. Check portal has active inquiries
4. Review sync error logs

### Rate Limit Errors

**Issue**: Getting 429 Too Many Requests  
**Solution**:

1. Reduce sync frequency
2. Use batch operations with delays
3. Implement exponential backoff retry
4. Contact API provider for limit increase

---

## Future Enhancements

### Phase 2

- [ ] Automatic lead assignment to agents
- [ ] Lead scoring based on inquiry source
- [ ] Email notifications for new leads
- [ ] Property price trend analysis

### Phase 3

- [ ] CRM integration for lead follow-up
- [ ] Automated property photography sync
- [ ] Virtual tour embedding from portals
- [ ] Comparative market analysis

### Phase 4

- [ ] AI-powered property recommendations
- [ ] Predictive lead scoring
- [ ] Market insights dashboard
- [ ] Integration with additional portals

---

## Support

For issues or questions:

1. Check logs: `backend/logs/estateflow.log`
2. Review this guide for troubleshooting
3. Contact API providers:
   - [Property24 Support](https://developer.property24.com/support)
   - [Private Property Partner Support](https://partners.privateproperty.com.za)

---

**Last Updated**: March 15, 2026  
**Version**: 1.0  
**Status**: Production Ready
