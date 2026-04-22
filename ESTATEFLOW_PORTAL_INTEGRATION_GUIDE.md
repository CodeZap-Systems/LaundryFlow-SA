# EstateFlow Portal Integration Guide

## Overview

The EstateFlow Portal Integration enables real estate agents to seamlessly search and import properties from leading South African property portals directly into LaundryFlow. This includes integration with **Property24** and **Private Property**, the two largest property portals in South Africa.

## Features

### 1. Property Search

Search for properties across multiple portals with advanced filtering options.

**Location:** `/estateflow/properties/search`

**Features:**

- Search by keyword (address/city)
- Filter by property type (Apartment, House, Townhouse, Commercial)
- Filter by price range (min/max)
- Filter by minimum bedrooms
- View search results in a card layout
- Import properties directly to your portfolio

**Supported Portals:**

- Property24
- Private Property

### 2. Synced Properties Management

Manage all properties you've imported from portals in one centralized location.

**Location:** `/estateflow/properties/synced`

**Features:**

- View all synced properties
- Filter by source portal
- Track sync status (Active, Pending, Failed)
- View last sync date/time
- Resync properties to update information
- Unsync properties to remove them

**Status Types:**

- **ACTIVE**: Property is successfully synced and available
- **PENDING**: Property sync is in progress
- **FAILED**: Property sync encountered an error

### 3. Portal Leads Dashboard

Track and manage leads generated from property searches on portals.

**Location:** `/estateflow/leads/portal`

**Features:**

- View all portal-generated leads
- Filter by status and source
- Track lead contact information
- Update lead status through pipeline
- Delete lead contacts
- View property details associated with each lead

**Lead Status Pipeline:**

1. **NEW**: Initial lead status when first imported
2. **CONTACTED**: You've reached out to the lead
3. **INTERESTED**: Lead has shown interest
4. **NEGOTIATING**: Actively negotiating with the lead
5. **CLOSED**: Deal has been closed

## How to Use

### Searching for Properties

1. Navigate to **EstateFlow Dashboard**
2. Click **"Search Portals"** button
3. Select the portal (Property24 or Private Property) using the tabs
4. Enter search criteria:
   - Keyword (address or city)
   - Property type
   - Price range (optional)
   - Minimum bedrooms (optional)
5. Click **"Search Properties"**
6. Browse results and click **"Import to LaundryFlow"** on properties you want to add

### Managing Synced Properties

1. Navigate to **EstateFlow > Properties > Synced**
2. Use filters to view properties by source
3. For each property, you can:
   - **Resync**: Update the property information
   - **Unsync**: Remove the property from your portfolio

### Managing Portal Leads

1. Navigate to **EstateFlow > Leads > Portal**
2. View all leads generated from portal searches
3. Search leads by name, email, or phone
4. Filter by status or source
5. Update lead status by clicking the status dropdown
6. Delete leads using the Delete button

## API Endpoints

### Search Endpoints

- `GET /api/estateflow/portals/property24/search` - Search Property24
- `GET /api/estateflow/portals/privateproperty/search` - Search Private Property

**Query Parameters:**

```
keyword: string (optional)
minPrice: number (optional)
maxPrice: number (optional)
propertyType: string (optional)
minBedrooms: number (optional)
page: number (default: 1)
pageSize: number (default: 20)
```

### Sync Endpoints

- `POST /api/estateflow/portals/property24/sync` - Sync Property24 properties
- `POST /api/estateflow/portals/privateproperty/sync` - Sync Private Property listings
- `POST /api/estateflow/portals/resync` - Resync a specific property
- `POST /api/estateflow/portals/unsync` - Remove synced property

**Request Body:**

```json
{
  "agentId": "string"
}
```

### Property Management Endpoints

- `GET /api/estateflow/portals/synced` - Get all synced properties
- `GET /api/estateflow/portals/leads` - Get portal leads

**Query Parameters:**

```
agentId: string (required)
source: "property24" | "privateproperty" (optional)
status: string (optional)
```

### Lead Management Endpoints

- `POST /api/estateflow/portals/leads/update-status` - Update lead status
- `POST /api/estateflow/portals/leads/delete` - Delete lead contact

## Database Schema

### SyncedProperty

- `id: string` - Unique identifier
- `address: string` - Property address
- `city: string` - City/Municipality
- `propertyType: string` - Type of property
- `price: number` - Property price in ZAR
- `source: string` - Portal source (property24 | privateproperty)
- `status: string` - Sync status (ACTIVE | PENDING | FAILED)
- `lastSyncedAt: Date` - Last sync timestamp
- `agentId: string` - Associated agent

### PortalLead

- `id: string` - Unique identifier
- `name: string` - Lead contact name
- `email: string` - Lead email
- `phone: string` - Lead phone number
- `propertyId: string` - Associated property
- `source: string` - Portal source
- `status: string` - Lead status in pipeline
- `createdAt: Date` - Lead creation timestamp
- `agentId: string` - Associated agent

## Features Coming Soon

- Automatic lead capture from property portal inquiries
- Bulk import of multiple properties
- Property24 and Private Property API authentication
- Automatic lead notifications via email/SMS
- Property listing synchronization to portals
- Lead scoring and prioritization
- Integration with CRM for lead management
- Export functionality for properties and leads
- Scheduled sync automation

## Troubleshooting

### Search Returns No Results

1. Check your search criteria
2. Try broader search terms (e.g., city name instead of specific address)
3. Ensure price range is reasonable for the area
4. Verify portal connectivity

### Properties Not Syncing

1. Check agent ID is correct
2. Verify property availability on source portal
3. Check system logs for sync errors
4. Try re-syncing the property

### Missing Lead Information

1. Verify lead was successfully imported
2. Check if lead has been deleted
3. Confirm agent access permissions

## Support

For issues or feature requests:

1. Check this guide for troubleshooting steps
2. Review backend logs for error details
3. Contact system administrator if problems persist

## Integration Details

### Property24 Integration

- Uses Property24 API for property searches
- Supports advanced property filtering
- Includes property images and descriptions
- Automatic lead tracking from inquiries

### Private Property Integration

- Uses Private Property API for listings
- Property type and location filtering
- Lead capture from inquiries
- Real-time availability updates

## Security Notes

- All requests require authentication via bearer token
- Agent can only access their own properties and leads
- API endpoints validate agentId authorization
- Data syncing is agent-specific

## Best Practices

1. **Regular Syncing**: Set a schedule to regularly resync properties
2. **Lead Follow-up**: Update lead status regularly to maintain pipeline
3. **Property Cleanup**: Delete properties that have been sold/rented
4. **Lead Prioritization**: Focus on "INTERESTED" and "NEGOTIATING" status leads
5. **Search Optimization**: Use specific criteria for better results

## Integration Flow

```
User Searches Portal
    ↓
Results Displayed
    ↓
User Imports Property
    ↓
Property Synced to Database
    ↓
Property Available for Management
    ↓
Leads Captured from Inquiries
    ↓
Leads Managed in Dashboard
    ↓
Pipeline Tracking & Status Updates
```

## Performance Considerations

- Search results are paginated (20 per page by default)
- Bulk syncing of multiple properties may take time
- Lead pagination helps manage large datasets
- Regular cleanup recommended for optimal performance

---

**Last Updated:** 2024
**Version:** 1.0
