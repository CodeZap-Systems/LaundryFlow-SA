const property24Service = require("../services/property24Service");
const privatePropertyService = require("../services/privatePropertyService");
const addpropService = require("../services/addpropService");
const sageEstateSync = require("../services/sageEstateSync");
const prisma = require("../client");

const SEARCH_CACHE_TTL_MS = 60 * 1000;
const SEARCH_CACHE_STALE_MS = 5 * 60 * 1000;
const AREA_CACHE_TTL_MS = 5 * 60 * 1000;
const searchCache = new Map();
const searchRefreshInFlight = new Map();
const areaCache = new Map();

const SOUTH_AFRICA_AREAS = [
  "Johannesburg",
  "Sandton",
  "Randburg",
  "Roodepoort",
  "Midrand",
  "Pretoria",
  "Centurion",
  "Soweto",
  "Cape Town",
  "Bellville",
  "Durban",
  "Umhlanga",
  "Pinetown",
  "Port Elizabeth",
  "Gqeberha",
  "East London",
  "Bloemfontein",
  "Polokwane",
  "Nelspruit",
  "Mbombela",
];

const normalizePortalSource = (value) => {
  const source = String(value || "")
    .trim()
    .toUpperCase();
  if (source === "PROPERTY24") return "PROPERTY24";
  if (source === "PRIVATEPROPERTY" || source === "PRIVATE_PROPERTY") {
    return "PRIVATE_PROPERTY";
  }
  if (source === "ADDPROP") return "ADDPROP";
  return null;
};

const sourceToClientValue = (value) => {
  const normalized = normalizePortalSource(value);
  if (normalized === "PROPERTY24") return "property24";
  if (normalized === "PRIVATE_PROPERTY") return "privateproperty";
  if (normalized === "ADDPROP") return "addprop";
  return "unknown";
};

const readCache = (store, key) => {
  const found = store.get(key);
  if (!found) return null;
  if (found.expiresAt < Date.now()) {
    store.delete(key);
    return null;
  }
  return found.value;
};

const writeCache = (store, key, value, ttlMs) => {
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
};

const writeSearchCache = (key, value) => {
  const now = Date.now();
  searchCache.set(key, {
    value,
    expiresAt: now + SEARCH_CACHE_TTL_MS,
    staleUntil: now + SEARCH_CACHE_TTL_MS + SEARCH_CACHE_STALE_MS,
  });
};

const getSearchCacheState = (key) => {
  const cached = searchCache.get(key);
  if (!cached) {
    return { hit: false, mode: "miss", value: null };
  }

  const now = Date.now();
  if (cached.expiresAt > now) {
    return { hit: true, mode: "fresh", value: cached.value };
  }

  if (cached.staleUntil > now) {
    return { hit: true, mode: "stale", value: cached.value };
  }

  searchCache.delete(key);
  return { hit: false, mode: "miss", value: null };
};

const refreshSearchInBackground = async (key, fetcher) => {
  if (searchRefreshInFlight.has(key)) return;

  const work = (async () => {
    try {
      const fresh = await fetcher();
      writeSearchCache(key, fresh);
    } catch (error) {
      console.error("SWR background refresh failed:", error.message);
    } finally {
      searchRefreshInFlight.delete(key);
    }
  })();

  searchRefreshInFlight.set(key, work);
};

const getSearchResultsSWR = async (key, fetcher) => {
  const state = getSearchCacheState(key);

  if (state.mode === "fresh") {
    return { data: state.value, cache: { hit: true, stale: false } };
  }

  if (state.mode === "stale") {
    refreshSearchInBackground(key, fetcher);
    return { data: state.value, cache: { hit: true, stale: true } };
  }

  const fresh = await fetcher();
  writeSearchCache(key, fresh);
  return { data: fresh, cache: { hit: false, stale: false } };
};

const normalizePagination = (page, pageSize) => {
  const safePage = Math.max(1, Number(page || 1));
  const safePageSize = Math.min(30, Math.max(6, Number(pageSize || 12)));
  return { page: safePage, pageSize: safePageSize };
};

/**
 * GET /api/estateflow/areas/suggest
 * Suggest area names for area-first search flow
 */
exports.suggestAreas = async (req, res) => {
  try {
    const query = String(req.query?.q || "").trim();
    const limit = Math.min(20, Math.max(5, Number(req.query?.limit || 8)));

    const cacheKey = `areas:${query.toLowerCase()}:${limit}`;
    const cached = readCache(areaCache, cacheKey);
    if (cached) {
      return res.json({ success: true, data: { areas: cached } });
    }

    const dbMatches = await prisma.property.findMany({
      where: query
        ? {
            city: {
              contains: query,
              mode: "insensitive",
            },
          }
        : undefined,
      select: { city: true },
      distinct: ["city"],
      take: limit * 2,
      orderBy: { city: "asc" },
    });

    const dbAreas = dbMatches
      .map((row) => String(row.city || "").trim())
      .filter(Boolean);

    const fallbackMatches = SOUTH_AFRICA_AREAS.filter((area) => {
      if (!query) return true;
      return area.toLowerCase().includes(query.toLowerCase());
    });

    const merged = [...new Set([...dbAreas, ...fallbackMatches])].slice(
      0,
      limit,
    );

    writeCache(areaCache, cacheKey, merged, AREA_CACHE_TTL_MS);

    return res.json({
      success: true,
      data: { areas: merged },
    });
  } catch (error) {
    console.error("Error suggesting areas:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to suggest areas",
      error: error.message,
    });
  }
};

/**
 * EstateFlow Controller
 * Handles property management, lead tracking, and portal integrations
 */

/**
 * POST /api/estateflow/properties/search-property24
 * Search for properties on Property24
 */
exports.searchProperty24 = async (req, res) => {
  try {
    // Support both POST with body and GET with query params
    const params = req.method === "GET" ? req.query : req.body;
    const {
      keyword,
      propertyType,
      minPrice,
      maxPrice,
      minBedrooms,
      city,
      page,
      pageSize,
    } = params;

    const area = String(city || keyword || "").trim();
    if (!area) {
      return res.status(400).json({
        success: false,
        message: "Area is required (city)",
      });
    }

    const pagination = normalizePagination(page, pageSize);
    const searchParams = {
      keyword: area,
      propertyType,
      minPrice,
      maxPrice,
      minBedrooms,
      city: area,
      page: pagination.page,
      pageSize: pagination.pageSize,
    };

    const cacheKey = `p24:${JSON.stringify(searchParams)}`;
    const { data: results, cache } = await getSearchResultsSWR(cacheKey, () =>
      property24Service.searchProperties(searchParams),
    );

    res.json({
      success: true,
      message: `Found ${results.results.length} properties on Property24`,
      data: results,
      cache,
    });
  } catch (error) {
    console.error("Error searching Property24:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to search Property24",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/properties/search-private-property
 * Search for properties on Private Property
 */
exports.searchPrivateProperty = async (req, res) => {
  try {
    // Support both POST with body and GET with query params
    const params = req.method === "GET" ? req.query : req.body;
    const {
      keyword,
      propertyType,
      minPrice,
      maxPrice,
      minBedrooms,
      city,
      page,
      pageSize,
    } = params;

    const area = String(city || keyword || "").trim();
    if (!area) {
      return res.status(400).json({
        success: false,
        message: "Area is required (city)",
      });
    }

    const pagination = normalizePagination(page, pageSize);
    const searchParams = {
      keyword: area,
      propertyType,
      minPrice,
      maxPrice,
      minBedrooms,
      city: area,
      page: pagination.page,
      pageSize: pagination.pageSize,
    };

    const cacheKey = `pp:${JSON.stringify(searchParams)}`;
    const { data: results, cache } = await getSearchResultsSWR(cacheKey, () =>
      privatePropertyService.searchProperties(searchParams),
    );

    res.json({
      success: true,
      message: `Found ${results.results.length} properties on Private Property`,
      data: results,
      cache,
    });
  } catch (error) {
    console.error("Error searching Private Property:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to search Private Property",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/properties/search-addprop
 * Search for properties on AddProp
 */
exports.searchAddProp = async (req, res) => {
  try {
    const params = req.method === "GET" ? req.query : req.body;
    const {
      keyword,
      propertyType,
      minPrice,
      maxPrice,
      minBedrooms,
      city,
      page,
      pageSize,
    } = params;

    const area = String(city || keyword || "").trim();
    if (!area) {
      return res.status(400).json({
        success: false,
        message: "Area is required (city)",
      });
    }

    const pagination = normalizePagination(page, pageSize);
    const searchParams = {
      keyword: area,
      propertyType,
      minPrice,
      maxPrice,
      minBedrooms,
      city: area,
      page: pagination.page,
      pageSize: pagination.pageSize,
    };

    const cacheKey = `ap:${JSON.stringify(searchParams)}`;
    const { data: results, cache } = await getSearchResultsSWR(cacheKey, () =>
      addpropService.searchProperties(searchParams),
    );

    res.json({
      success: true,
      message: `Found ${results.results.length} properties on AddProp`,
      data: results,
      cache,
    });
  } catch (error) {
    console.error("Error searching AddProp:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to search AddProp",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/sync/property24
 * Sync Property24 properties to local database
 */
exports.syncProperty24Properties = async (req, res) => {
  try {
    const { agentId, filters } = req.body;

    if (!agentId) {
      return res.status(400).json({
        success: false,
        message: "agentId is required",
      });
    }

    const results = await property24Service.syncAgentProperties(
      agentId,
      filters || {},
    );

    res.json({
      success: true,
      message: `Property24 sync complete`,
      data: {
        synced: results.synced,
        updated: results.updated,
        errors: results.errors,
        total: results.total,
      },
    });
  } catch (error) {
    console.error("Error syncing Property24 properties:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to sync Property24 properties",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/sync/private-property
 * Sync Private Property listings to local database
 */
exports.syncPrivatePropertyListings = async (req, res) => {
  try {
    const { agentId, filters } = req.body;

    if (!agentId) {
      return res.status(400).json({
        success: false,
        message: "agentId is required",
      });
    }

    const results = await privatePropertyService.syncAgentProperties(
      agentId,
      filters || {},
    );

    res.json({
      success: true,
      message: `Private Property sync complete`,
      data: {
        synced: results.synced,
        updated: results.updated,
        errors: results.errors,
        total: results.total,
      },
    });
  } catch (error) {
    console.error("Error syncing Private Property listings:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to sync Private Property listings",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/sync/addprop
 * Sync AddProp properties to local database
 */
exports.syncAddPropListings = async (req, res) => {
  try {
    const { agentId, filters } = req.body;

    if (!agentId) {
      return res.status(400).json({
        success: false,
        message: "agentId is required",
      });
    }

    const results = await addpropService.syncAgentProperties(
      agentId,
      filters || {},
    );

    res.json({
      success: true,
      message: "AddProp sync complete",
      data: {
        synced: results.synced,
        updated: results.updated,
        errors: results.errors,
        total: results.total,
      },
    });
  } catch (error) {
    console.error("Error syncing AddProp listings:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to sync AddProp listings",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/sync/all-portals
 * Sync both Property24 and Private Property for an agent
 */
exports.syncAllPortals = async (req, res) => {
  try {
    const { agentId, filters } = req.body;

    if (!agentId) {
      return res.status(400).json({
        success: false,
        message: "agentId is required",
      });
    }

    // Sync both portals in parallel
    const [property24Results, privatePropertyResults, addpropResults] =
      await Promise.all([
        property24Service.syncAgentProperties(
          agentId,
          filters?.property24 || {},
        ),
        privatePropertyService.syncAgentProperties(
          agentId,
          filters?.privateProperty || {},
        ),
        addpropService.syncAgentProperties(agentId, filters?.addprop || {}),
      ]);

    res.json({
      success: true,
      message: `Portal sync complete`,
      data: {
        property24: {
          synced: property24Results.synced,
          updated: property24Results.updated,
          errors: property24Results.errors,
          total: property24Results.total,
        },
        privateProperty: {
          synced: privatePropertyResults.synced,
          updated: privatePropertyResults.updated,
          errors: privatePropertyResults.errors,
          total: privatePropertyResults.total,
        },
        addprop: {
          synced: addpropResults.synced,
          updated: addpropResults.updated,
          errors: addpropResults.errors,
          total: addpropResults.total,
        },
      },
    });
  } catch (error) {
    console.error("Error syncing all portals:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to sync portals",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/sync/property-leads
 * Sync leads from portals for specific property
 */
exports.syncPropertyLeads = async (req, res) => {
  try {
    const { propertyId, portal } = req.body;

    if (!propertyId || !portal) {
      return res.status(400).json({
        success: false,
        message:
          "propertyId and portal (PROPERTY24 or PRIVATE_PROPERTY) are required",
      });
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    let results;

    if (portal === "PROPERTY24" && property.property24Id) {
      results = await property24Service.syncPropertyLeads(
        propertyId,
        property.property24Id,
      );
    } else if (portal === "PRIVATE_PROPERTY" && property.privatePropertyId) {
      results = await privatePropertyService.syncPropertyInquiries(
        propertyId,
        property.privatePropertyId,
      );
    } else if (portal === "ADDPROP" && property.addpropId) {
      results = await addpropService.syncPropertyLeads(
        propertyId,
        property.addpropId,
      );
    } else {
      return res.status(400).json({
        success: false,
        message: `Property not synced with ${portal}`,
      });
    }

    res.json({
      success: true,
      message: `Leads synced for property`,
      data: {
        synced: results.synced,
        errors: results.errors,
      },
    });
  } catch (error) {
    console.error("Error syncing property leads:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to sync property leads",
      error: error.message,
    });
  }
};

/**
 * GET /api/estateflow/properties/:propertyId
 * Get property details
 */
exports.getProperty = async (req, res) => {
  try {
    const { propertyId } = req.params;

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        agent: {
          select: { id: true, name: true, phone: true, email: true },
        },
        leads: {
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        applications: {
          orderBy: { appliedAt: "desc" },
          take: 10,
        },
      },
    });

    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    res.json({
      success: true,
      data: property,
    });
  } catch (error) {
    console.error("Error retrieving property:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve property",
      error: error.message,
    });
  }
};

/**
 * GET /api/estateflow/properties
 * List all properties for agent
 */
exports.listProperties = async (req, res) => {
  try {
    const { agentId, status, source, page = 1, pageSize = 20 } = req.query;

    const where = {};
    if (agentId) where.agentId = agentId;
    if (status) where.status = status;
    if (source) where.propertySource = source;

    const [properties, total] = await Promise.all([
      prisma.property.findMany({
        where,
        include: {
          agent: {
            select: { id: true, name: true },
          },
          leads: {
            select: { id: true, status: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (parseInt(page) - 1) * parseInt(pageSize),
        take: parseInt(pageSize),
      }),
      prisma.property.count({ where }),
    ]);

    res.json({
      success: true,
      data: properties,
      pagination: {
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        totalPages: Math.ceil(total / parseInt(pageSize)),
      },
    });
  } catch (error) {
    console.error("Error listing properties:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to list properties",
      error: error.message,
    });
  }
};

/**
 * PATCH /api/estateflow/properties/:propertyId/status
 * Update property status and sync to portals
 */
exports.updatePropertyStatus = async (req, res) => {
  try {
    const { propertyId } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "status is required",
      });
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    // Update locally
    const updated = await prisma.property.update({
      where: { id: propertyId },
      data: { status },
    });

    // Update on portals if property is synced
    const errors = [];

    if (property.privatePropertyId) {
      try {
        await privatePropertyService.updateListingStatus(propertyId, status);
      } catch (error) {
        errors.push(`Failed to update Private Property: ${error.message}`);
      }
    }

    if (property.property24Id) {
      try {
        await property24Service.publishListingToProperty24(propertyId);
      } catch (error) {
        errors.push(`Failed to update Property24: ${error.message}`);
      }
    }

    res.json({
      success: errors.length === 0,
      message: "Property status updated",
      data: updated,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Error updating property status:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to update property status",
      error: error.message,
    });
  }
};

/**
 * GET /api/estateflow/leads
 * List leads with filtering
 */
exports.listLeads = async (req, res) => {
  try {
    const { propertyId, source, status, page = 1, pageSize = 20 } = req.query;

    const where = {};
    if (propertyId) where.propertyId = propertyId;
    if (source) where.source = source;
    if (status) where.status = status;

    const [leads, total] = await Promise.all([
      prisma.propertyLead.findMany({
        where,
        include: {
          property: {
            select: { id: true, address: true, city: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (parseInt(page) - 1) * parseInt(pageSize),
        take: parseInt(pageSize),
      }),
      prisma.propertyLead.count({ where }),
    ]);

    res.json({
      success: true,
      data: leads,
      pagination: {
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        totalPages: Math.ceil(total / parseInt(pageSize)),
      },
    });
  } catch (error) {
    console.error("Error listing leads:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to list leads",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/leads/:leadId/contact
 * Mark lead as contacted
 */
exports.contactLead = async (req, res) => {
  try {
    const { leadId } = req.params;
    const { notes } = req.body;

    const lead = await prisma.propertyLead.update({
      where: { id: leadId },
      data: {
        status: "CONTACTED",
        lastContacted: new Date(),
        ...(notes && { notes }),
      },
    });

    res.json({
      success: true,
      message: "Lead marked as contacted",
      data: lead,
    });
  } catch (error) {
    console.error("Error contacting lead:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to contact lead",
      error: error.message,
    });
  }
};

/**
 * GET /api/estateflow/portals/synced
 * Get synced properties for agent
 */
exports.getSyncedProperties = async (req, res) => {
  try {
    const { agentId, source } = req.query;

    if (!agentId) {
      return res.status(400).json({
        success: false,
        message: "agentId is required",
      });
    }

    const where = { agentId };
    if (source) {
      const normalized = normalizePortalSource(source);
      where.propertySource = normalized || source;
    }

    const properties = await prisma.property.findMany({
      where,
      select: {
        id: true,
        address: true,
        city: true,
        propertyType: true,
        price: true,
        status: true,
        propertySource: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
    });

    // Map to PortalProperty format
    const syncedProperties = properties.map((prop) => ({
      id: prop.id,
      address: prop.address,
      city: prop.city,
      propertyType: prop.propertyType,
      price: prop.price,
      source: sourceToClientValue(prop.propertySource),
      status: prop.status,
      lastSyncedAt: prop.updatedAt,
    }));

    res.json({
      success: true,
      data: syncedProperties,
    });
  } catch (error) {
    console.error("Error getting synced properties:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to get synced properties",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/portals/unsync
 * Remove a synced property
 */
exports.unsyncProperty = async (req, res) => {
  try {
    const { propertyId, agentId } = req.body;

    if (!propertyId || !agentId) {
      return res.status(400).json({
        success: false,
        message: "propertyId and agentId are required",
      });
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property || property.agentId !== agentId) {
      return res.status(404).json({
        success: false,
        message: "Property not found or unauthorized",
      });
    }

    // Delete the property
    await prisma.property.delete({
      where: { id: propertyId },
    });

    res.json({
      success: true,
      message: "Property unsynced successfully",
      data: { success: true },
    });
  } catch (error) {
    console.error("Error unsyncing property:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to unsync property",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/portals/resync
 * Resync a property
 */
exports.resyncProperty = async (req, res) => {
  try {
    const { propertyId, agentId } = req.body;

    if (!propertyId || !agentId) {
      return res.status(400).json({
        success: false,
        message: "propertyId and agentId are required",
      });
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property || property.agentId !== agentId) {
      return res.status(404).json({
        success: false,
        message: "Property not found or unauthorized",
      });
    }

    // Update the property sync timestamp
    await prisma.property.update({
      where: { id: propertyId },
      data: {
        updatedAt: new Date(),
        status: "AVAILABLE", // Reset to available on resync
      },
    });

    res.json({
      success: true,
      message: "Property resynced successfully",
      data: { success: true },
    });
  } catch (error) {
    console.error("Error resyncing property:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to resync property",
      error: error.message,
    });
  }
};

/**
 * GET /api/estateflow/portals/leads
 * Get portal leads for agent
 */
exports.getPortalLeads = async (req, res) => {
  try {
    const { agentId, status, source } = req.query;

    if (!agentId) {
      return res.status(400).json({
        success: false,
        message: "agentId is required",
      });
    }

    const where = {
      property: {
        agentId,
      },
    };

    if (status) where.status = status;
    if (source) {
      const normalized = normalizePortalSource(source);
      where.source = normalized || source;
    }

    const leads = await prisma.propertyLead.findMany({
      where,
      include: {
        property: {
          select: {
            id: true,
            address: true,
            city: true,
            price: true,
            propertySource: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Map to PortalLead format
    const portalLeads = leads.map((lead) => ({
      id: lead.id,
      name: lead.customerName,
      email: lead.customerEmail,
      phone: lead.customerPhone,
      propertyAddress: lead.property.address,
      propertyCity: lead.property.city,
      propertyPrice: lead.property.price,
      source: sourceToClientValue(lead.source || lead.property.propertySource),
      status: lead.status,
      createdAt: lead.createdAt,
      contactedAt: lead.lastContacted,
      agentId,
    }));

    res.json({
      success: true,
      data: portalLeads,
    });
  } catch (error) {
    console.error("Error getting portal leads:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to get portal leads",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/portals/leads/update-status
 * Update lead status
 */
exports.updateLeadStatus = async (req, res) => {
  try {
    const { leadId, status, agentId } = req.body;

    if (!leadId || !status || !agentId) {
      return res.status(400).json({
        success: false,
        message: "leadId, status, and agentId are required",
      });
    }

    // Verify lead belongs to agent
    const lead = await prisma.propertyLead.findUnique({
      where: { id: leadId },
      include: {
        property: {
          select: { agentId: true },
        },
      },
    });

    if (!lead || lead.property.agentId !== agentId) {
      return res.status(404).json({
        success: false,
        message: "Lead not found or unauthorized",
      });
    }

    // Update lead status
    const updatedLead = await prisma.propertyLead.update({
      where: { id: leadId },
      data: {
        status,
        lastContacted: new Date(),
      },
    });

    res.json({
      success: true,
      message: "Lead status updated",
      data: {
        id: updatedLead.id,
        name: updatedLead.customerName,
        email: updatedLead.customerEmail,
        phone: updatedLead.customerPhone,
        status: updatedLead.status,
        createdAt: updatedLead.createdAt,
      },
    });
  } catch (error) {
    console.error("Error updating lead status:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to update lead status",
      error: error.message,
    });
  }
};

/**
 * POST /api/estateflow/portals/leads/delete
 * Delete a lead contact
 */
exports.deleteLeadContact = async (req, res) => {
  try {
    const { leadId, agentId } = req.body;

    if (!leadId || !agentId) {
      return res.status(400).json({
        success: false,
        message: "leadId and agentId are required",
      });
    }

    // Verify lead belongs to agent
    const lead = await prisma.propertyLead.findUnique({
      where: { id: leadId },
      include: {
        property: {
          select: { agentId: true },
        },
      },
    });

    if (!lead || lead.property.agentId !== agentId) {
      return res.status(404).json({
        success: false,
        message: "Lead not found or unauthorized",
      });
    }

    // Delete the lead
    await prisma.propertyLead.delete({
      where: { id: leadId },
    });

    res.json({
      success: true,
      message: "Lead deleted successfully",
      data: { success: true },
    });
  } catch (error) {
    console.error("Error deleting lead:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to delete lead",
      error: error.message,
    });
  }
};

module.exports = exports;
