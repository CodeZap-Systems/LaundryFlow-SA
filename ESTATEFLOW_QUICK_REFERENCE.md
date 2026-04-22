# EstateFlow Portal Integration - Quick Reference

## Quick Start

### For Users

1. Go to **EstateFlow Dashboard**
2. Click **"Search Portals"** to find properties
3. Click **"View Synced Properties"** to manage imported properties
4. Click **"Manage Portal Leads"** to track inquiries

### For Developers

#### Running the Application

```bash
# Frontend
cd frontend
npm install
npm run dev

# Backend
cd backend
npm install
npm run dev
```

#### API Testing

```bash
# Property24 Search
GET http://localhost:3001/api/estateflow/portals/property24/search?keyword=johannesburg&minPrice=500000

# Private Property Search
GET http://localhost:3001/api/estateflow/portals/privateproperty/search?propertyType=APARTMENT

# Get Synced Properties
GET http://localhost:3001/api/estateflow/portals/synced?agentId=USER_ID

# Get Portal Leads
GET http://localhost:3001/api/estateflow/portals/leads?agentId=USER_ID
```

## File Reference

### Frontend Files Created/Modified

| File                                                 | Type    | Purpose                      |
| ---------------------------------------------------- | ------- | ---------------------------- |
| `frontend/app/estateflow/properties/search/page.tsx` | NEW     | Property search interface    |
| `frontend/app/estateflow/properties/synced/page.tsx` | NEW     | Synced properties management |
| `frontend/app/estateflow/leads/portal/page.tsx`      | NEW     | Portal leads dashboard       |
| `frontend/app/estateflow/page.tsx`                   | UPDATED | Dashboard with portal links  |
| `frontend/lib/api.ts`                                | UPDATED | New API functions            |

### Backend Files Modified

| File                                              | Type    | Purpose              |
| ------------------------------------------------- | ------- | -------------------- |
| `backend/src/routes/estateflow.js`                | UPDATED | New portal routes    |
| `backend/src/controllers/estateflowController.js` | UPDATED | Portal functionality |

### Documentation Files Created

| File                                     | Purpose            |
| ---------------------------------------- | ------------------ |
| `ESTATEFLOW_PORTAL_INTEGRATION_GUIDE.md` | User guide         |
| `ESTATEFLOW_IMPLEMENTATION_SUMMARY.md`   | Technical overview |
| `ESTATEFLOW_QUICK_REFERENCE.md`          | This file          |

## Key Endpoints

### Search

```
GET /api/estateflow/portals/property24/search?keyword=address&minPrice=100000
GET /api/estateflow/portals/privateproperty/search?propertyType=HOUSE
```

### Sync Management

```
POST /api/estateflow/portals/property24/sync { agentId }
POST /api/estateflow/portals/privateproperty/sync { agentId }
POST /api/estateflow/portals/resync { propertyId, agentId }
POST /api/estateflow/portals/unsync { propertyId, agentId }
```

### Data Retrieval

```
GET /api/estateflow/portals/synced?agentId=ID&source=property24
GET /api/estateflow/portals/leads?agentId=ID&status=NEW
```

### Lead Management

```
POST /api/estateflow/portals/leads/update-status { leadId, status, agentId }
POST /api/estateflow/portals/leads/delete { leadId, agentId }
```

## Component Structure

### Property Search Page

```
PropertySearchPage
  ├── Header with title
  ├── Tab selector (Property24 / Private Property)
  ├── Search form
  │   ├── Keyword input
  │   ├── Property type select
  │   ├── Price range inputs
  │   ├── Bedrooms input
  │   └── Search button
  ├── Results section
  │   └── Property cards
  │       ├── Image placeholder
  │       ├── Address info
  │       ├── Specs badges
  │       ├── Price display
  │       └── Import button
  └── Error handling
```

### Synced Properties Page

```
SyncedPropertiesPage
  ├── Header with refresh
  ├── Filter tabs
  ├── Results table
  │   ├── Address column
  │   ├── Source column
  │   ├── Status column
  │   ├── Last synced column
  │   └── Actions menu
  └── Error handling
```

### Portal Leads Page

```
PortalLeadsPage
  ├── Statistics cards
  ├── Search & filter section
  ├── Leads table
  │   ├── Contact info
  │   ├── Property info
  │   ├── Source badge
  │   ├── Status dropdown
  │   ├── Date column
  │   └── Delete button
  └── Error handling
```

## Common Tasks

### Add Search Functionality to New Portal

1. Create service in `backend/src/services/`
2. Add search function to controller
3. Add route to `estateflow.js`
4. Update API in `frontend/lib/api.ts`
5. Add portal tab to search page

### Add New Lead Field

1. Update Prisma schema
2. Run migration: `npx prisma migrate dev`
3. Update database queries in controller
4. Update frontend display in leads table
5. Update TypeScript interfaces

### Customize Search Filters

1. Frontend: Update form inputs in `search/page.tsx`
2. Backend: Add filter parameters to controller
3. API: Update query parameter handling

## Debugging

### Frontend Issues

```bash
# Clear Next.js cache
rm -rf .next

# Check API calls
Open browser DevTools > Network tab

# Check console errors
Open browser DevTools > Console tab
```

### Backend Issues

```bash
# Check server logs
npm run dev

# Test API directly
curl -H "Authorization: Bearer TOKEN" http://localhost:3001/api/estateflow/portals/synced?agentId=ID

# Database inspection
npx prisma studio
```

## Performance Tips

1. **Minimize API Calls:** Use pagination for large datasets
2. **Cache Results:** Implement local caching for frequent searches
3. **Lazy Load Images:** Use Next.js Image component
4. **Database Indexes:** Add indexes on frequently queried fields
5. **API Rate Limiting:** Implement rate limits on portal calls

## Security Checklist

- [ ] All routes require authentication
- [ ] AgentId validation prevents unauthorized access
- [ ] Input sanitization on search parameters
- [ ] Rate limiting implemented
- [ ] CORS properly configured
- [ ] Environment variables secured
- [ ] API keys not exposed
- [ ] SQL injection prevention (Prisma handles this)

## Common Errors

| Error               | Solution                                             |
| ------------------- | ---------------------------------------------------- |
| "AgentId not found" | Ensure user is logged in and agentId in localStorage |
| "Portal not found"  | Check property is synced with selected portal        |
| "Search timeout"    | Broaden search criteria, check portal availability   |
| "Sync failed"       | Verify portal API connectivity, check logs           |
| "401 Unauthorized"  | Verify token is valid and not expired                |

## Next Steps

1. Test all features in development environment
2. Deploy to staging environment
3. Run comprehensive test suite
4. Deploy to production
5. Monitor for errors in production logs
6. Gather user feedback
7. Plan enhancements based on usage

## Support Resources

- **Guide:** See `ESTATEFLOW_PORTAL_INTEGRATION_GUIDE.md`
- **Technical:** See `ESTATEFLOW_IMPLEMENTATION_SUMMARY.md`
- **Code:** Check comments in source files
- **Issues:** Check server logs and browser DevTools

## Related Documentation

- User Guide: `ESTATEFLOW_PORTAL_INTEGRATION_GUIDE.md`
- Technical Summary: `ESTATEFLOW_IMPLEMENTATION_SUMMARY.md`
- Main README: `README.md`
- Setup Guide: `SETUP_GUIDE.md`

---

**Document Version:** 1.0
**Last Updated:** 2024
