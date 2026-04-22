const axios = require("axios");
const prisma = require("../client/prisma");

/**
 * Property24 API Integration Service
 * Syncs property listings from Property24 South African portal
 * Handles property data, agent information, and lead tracking
 */

const PROPERTY24_BASE_URL =
  process.env.PROPERTY24_BASE_URL || "https://api.property24.com/v1";

/**
 * Create Property24 API client
 */
const property24Client = axios.create({
  baseURL: PROPERTY24_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

/**
 * Add interceptor to inject auth headers
 */
property24Client.interceptors.request.use((config) => {
  const apiKey = process.env.PROPERTY24_API_KEY;
  if (!apiKey) {
    throw new Error("PROPERTY24_API_KEY environment variable is required");
  }

  config.headers["X-API-Key"] = apiKey;
  config.headers["Authorization"] = `Bearer ${apiKey}`;

  return config;
});

/**
 * Error handling interceptor
 */
property24Client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error("❌ Property24 API authentication failed");
    }
    if (error.response?.status === 429) {
      console.error("❌ Property24 API rate limit exceeded");
    }
    throw error;
  },
);

/**
 * Search for properties on Property24
 * @param {Object} filters - Search filters
 * @param {string} filters.keyword - Address/suburb search
 * @param {string} filters.propertyType - APARTMENT, HOUSE, TOWNHOUSE, COMMERCIAL
 * @param {number} filters.minPrice - Minimum price in ZAR
 * @param {number} filters.maxPrice - Maximum price in ZAR
 * @param {number} filters.minBedrooms - Minimum bedrooms
 * @param {number} filters.maxBedrooms - Maximum bedrooms
 * @param {string} filters.city - City name
 * @param {number} filters.page - Page number (default: 1)
 * @param {number} filters.pageSize - Results per page (default: 20)
 */
exports.searchProperties = async (filters = {}) => {
  try {
    const params = {
      page: filters.page || 1,
      pageSize: filters.pageSize || 20,
      ...(filters.keyword && { q: filters.keyword }),
      ...(filters.propertyType && { propertyType: filters.propertyType }),
      ...(filters.minPrice && { minPrice: filters.minPrice }),
      ...(filters.maxPrice && { maxPrice: filters.maxPrice }),
      ...(filters.minBedrooms && { minBeds: filters.minBedrooms }),
      ...(filters.maxBedrooms && { maxBeds: filters.maxBedrooms }),
      ...(filters.city && { city: filters.city }),
    };

    console.log(`🔍 Searching Property24 with filters:`, filters);
    const response = await property24Client.get("/properties/search", {
      params,
    });

    console.log(
      `✅ Found ${response.data.results?.length || 0} properties on Property24`,
    );
    return {
      results: response.data.results || [],
      totalCount: response.data.totalCount || 0,
      page: response.data.page || 1,
      pageSize: response.data.pageSize || 20,
    };
  } catch (error) {
    console.error("❌ Error searching Property24:", error.message);
    throw error;
  }
};

/**
 * Get detailed property information from Property24
 * @param {string} propertyId - Property24 property ID
 */
exports.getPropertyDetails = async (propertyId) => {
  try {
    const response = await property24Client.get(`/properties/${propertyId}`);
    console.log(`✅ Retrieved Property24 property ${propertyId}`);
    return response.data;
  } catch (error) {
    console.error(
      `❌ Error retrieving Property24 property ${propertyId}:`,
      error.message,
    );
    throw error;
  }
};

/**
 * Sync Property24 property to local database
 * @param {Object} property24Data - Property data from Property24 API
 * @param {string} agentId - LaundryFlow agent ID to assign property
 */
exports.syncPropertyToDatabase = async (property24Data, agentId) => {
  try {
    // Check if property already exists from Property24
    const existingProperty = await prisma.property.findFirst({
      where: {
        property24Id: property24Data.id,
      },
    });

    if (existingProperty) {
      // Update existing property
      const updated = await prisma.property.update({
        where: { id: existingProperty.id },
        data: {
          address: property24Data.address,
          city: property24Data.city,
          postalCode: property24Data.postalCode,
          propertyType: property24Data.propertyType,
          bedrooms: property24Data.bedrooms,
          bathrooms: property24Data.bathrooms,
          size: property24Data.size,
          price: property24Data.price,
          description: property24Data.description,
          images: JSON.stringify(property24Data.images || []),
          status: property24Data.status || "AVAILABLE",
          property24LastSyncedAt: new Date(),
          property24ListingUrl: property24Data.listingUrl,
        },
      });

      console.log(
        `✅ Updated Property24 property ${property24Data.id} in database`,
      );
      return updated;
    }

    // Create new property
    const newProperty = await prisma.property.create({
      data: {
        address: property24Data.address,
        city: property24Data.city,
        postalCode: property24Data.postalCode,
        propertyType: property24Data.propertyType,
        bedrooms: property24Data.bedrooms,
        bathrooms: property24Data.bathrooms,
        size: property24Data.size,
        price: property24Data.price,
        description: property24Data.description,
        images: JSON.stringify(property24Data.images || []),
        status: property24Data.status || "AVAILABLE",
        agentId,
        property24Id: property24Data.id,
        property24LastSyncedAt: new Date(),
        property24ListingUrl: property24Data.listingUrl,
        propertySource: "PROPERTY24",
      },
    });

    console.log(
      `✅ Synced Property24 property ${property24Data.id} to database as ${newProperty.id}`,
    );
    return newProperty;
  } catch (error) {
    console.error(
      "❌ Error syncing Property24 property to database:",
      error.message,
    );
    throw error;
  }
};

/**
 * Sync all Property24 listings for an agent
 * @param {string} agentId - LaundryFlow agent ID
 * @param {Object} searchFilters - Filters for Property24 search
 */
exports.syncAgentProperties = async (agentId, searchFilters = {}) => {
  try {
    console.log(`🔄 Starting Property24 sync for agent ${agentId}`);

    // Get agent info
    const agent = await prisma.user.findUnique({
      where: { id: agentId },
    });

    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    // Search Property24 with agent's search preferences
    const searchResults = await exports.searchProperties(searchFilters);

    if (!searchResults.results.length) {
      console.log("ℹ️ No properties found on Property24");
      return { synced: 0, updated: 0, errors: 0 };
    }

    let synced = 0;
    let updated = 0;
    let errors = 0;

    // Sync each property
    for (const property24Property of searchResults.results) {
      try {
        const existingProperty = await prisma.property.findFirst({
          where: { property24Id: property24Property.id },
        });

        if (existingProperty) {
          updated++;
        } else {
          synced++;
        }

        await exports.syncPropertyToDatabase(property24Property, agentId);
      } catch (syncError) {
        console.error(
          `⚠️ Error syncing property ${property24Property.id}:`,
          syncError.message,
        );
        errors++;
      }
    }

    console.log(
      `✅ Property24 sync complete: ${synced} new, ${updated} updated, ${errors} errors`,
    );
    return { synced, updated, errors, total: searchResults.results.length };
  } catch (error) {
    console.error(
      "❌ Error syncing agent properties from Property24:",
      error.message,
    );
    throw error;
  }
};

/**
 * Search for leads/interested buyers on Property24
 * @param {string} propertyId - Property24 property ID
 */
exports.getPropertyLeads = async (propertyId) => {
  try {
    const response = await property24Client.get(
      `/properties/${propertyId}/leads`,
    );
    console.log(
      `✅ Retrieved ${response.data.length || 0} leads for Property24 property ${propertyId}`,
    );
    return response.data;
  } catch (error) {
    console.error(
      `❌ Error retrieving leads for Property24 property ${propertyId}:`,
      error.message,
    );
    throw error;
  }
};

/**
 * Sync Property24 leads to local database
 * @param {string} laundryflowPropertyId - Local property ID
 * @param {string} property24PropertyId - Property24 property ID
 */
exports.syncPropertyLeads = async (
  laundryflowPropertyId,
  property24PropertyId,
) => {
  try {
    console.log(`🔄 Syncing leads for property ${property24PropertyId}`);

    const property = await prisma.property.findUnique({
      where: { id: laundryflowPropertyId },
    });

    if (!property) {
      throw new Error(`Property ${laundryflowPropertyId} not found`);
    }

    // Get leads from Property24
    const property24Leads =
      await exports.getPropertyLeads(property24PropertyId);

    if (!property24Leads.length) {
      console.log("ℹ️ No new leads on Property24");
      return { synced: 0, errors: 0 };
    }

    let synced = 0;
    let errors = 0;

    // Sync each lead
    for (const property24Lead of property24Leads) {
      try {
        // Check if lead already exists
        const existingLead = await prisma.propertyLead.findFirst({
          where: {
            propertyId: laundryflowPropertyId,
            customerEmail: property24Lead.email,
          },
        });

        if (!existingLead) {
          await prisma.propertyLead.create({
            data: {
              propertyId: laundryflowPropertyId,
              customerName: property24Lead.name,
              customerEmail: property24Lead.email,
              customerPhone: property24Lead.phone,
              status: "NEW",
              source: "PROPERTY24",
              notes: `Synced from Property24 on ${new Date().toISOString()}`,
              scoreValue: property24Lead.scoreValue || 0,
              property24LeadId: property24Lead.id,
            },
          });
          synced++;
        }
      } catch (leadError) {
        console.error(`⚠️ Error syncing lead:`, leadError.message);
        errors++;
      }
    }

    console.log(
      `✅ Leads sync complete: ${synced} new leads, ${errors} errors`,
    );
    return { synced, errors };
  } catch (error) {
    console.error(
      "❌ Error syncing property leads from Property24:",
      error.message,
    );
    throw error;
  }
};

/**
 * Post a listing back to Property24
 * Used to sync changes made in LaundryFlow back to Property24
 * @param {string} laundryflowPropertyId - Local property ID
 */
exports.publishListingToProperty24 = async (laundryflowPropertyId) => {
  try {
    const property = await prisma.property.findUnique({
      where: { id: laundryflowPropertyId },
    });

    if (!property || !property.property24Id) {
      throw new Error("Property not from Property24 or property24Id not set");
    }

    const publishData = {
      address: property.address,
      city: property.city,
      propertyType: property.propertyType,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      size: property.size,
      price: property.price,
      description: property.description,
      images: property.images ? JSON.parse(property.images) : [],
      status: property.status,
    };

    const response = await property24Client.put(
      `/properties/${property.property24Id}`,
      publishData,
    );

    console.log(`✅ Published property ${laundryflowPropertyId} to Property24`);
    return response.data;
  } catch (error) {
    console.error("❌ Error publishing listing to Property24:", error.message);
    throw error;
  }
};

module.exports = exports;
