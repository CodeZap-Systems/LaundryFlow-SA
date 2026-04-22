const axios = require("axios");
const prisma = require("../client/prisma");

/**
 * Private Property API Integration Service
 * Syncs property listings from Private Property South African portal
 * Handles property data, pricing, and lead tracking
 */

const PRIVATE_PROPERTY_BASE_URL =
  process.env.PRIVATE_PROPERTY_BASE_URL ||
  "https://api.privateproperty.com.za/v1";

/**
 * Create Private Property API client
 */
const privatePropertyClient = axios.create({
  baseURL: PRIVATE_PROPERTY_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

/**
 * Add interceptor to inject auth headers
 */
privatePropertyClient.interceptors.request.use((config) => {
  const apiKey = process.env.PRIVATE_PROPERTY_API_KEY;
  if (!apiKey) {
    throw new Error(
      "PRIVATE_PROPERTY_API_KEY environment variable is required",
    );
  }

  config.headers["X-API-Key"] = apiKey;
  config.headers["Authorization"] = `Bearer ${apiKey}`;

  return config;
});

/**
 * Error handling interceptor
 */
privatePropertyClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error("❌ Private Property API authentication failed");
    }
    if (error.response?.status === 429) {
      console.error("❌ Private Property API rate limit exceeded");
    }
    throw error;
  },
);

/**
 * Search for properties on Private Property
 * @param {Object} filters - Search filters
 * @param {string} filters.keyword - Address/suburb search
 * @param {string} filters.propertyType - APARTMENT, HOUSE, TOWNHOUSE, COMMERCIAL
 * @param {number} filters.minPrice - Minimum price in ZAR
 * @param {number} filters.maxPrice - Maximum price in ZAR
 * @param {number} filters.minBedrooms - Minimum bedrooms
 * @param {string} filters.city - City name
 * @param {string} filters.sortBy - Sort field (price, dateAdded, relevance)
 * @param {number} filters.page - Page number (default: 1)
 * @param {number} filters.pageSize - Results per page (default: 20)
 */
exports.searchProperties = async (filters = {}) => {
  try {
    const params = {
      page: filters.page || 1,
      pageSize: filters.pageSize || 20,
      ...(filters.keyword && { search: filters.keyword }),
      ...(filters.propertyType && { category: filters.propertyType }),
      ...(filters.minPrice && { minPrice: filters.minPrice }),
      ...(filters.maxPrice && { maxPrice: filters.maxPrice }),
      ...(filters.minBedrooms && { bedrooms: filters.minBedrooms }),
      ...(filters.city && { city: filters.city }),
      ...(filters.sortBy && { sort: filters.sortBy }),
    };

    console.log(`🔍 Searching Private Property with filters:`, filters);
    const response = await privatePropertyClient.get("/listings/search", {
      params,
    });

    console.log(
      `✅ Found ${response.data.listings?.length || 0} properties on Private Property`,
    );
    return {
      results: response.data.listings || [],
      totalCount: response.data.totalCount || 0,
      page: response.data.page || 1,
      pageSize: response.data.pageSize || 20,
    };
  } catch (error) {
    console.error("❌ Error searching Private Property:", error.message);
    throw error;
  }
};

/**
 * Get detailed property information from Private Property
 * @param {string} listingId - Private Property listing ID
 */
exports.getPropertyDetails = async (listingId) => {
  try {
    const response = await privatePropertyClient.get(`/listings/${listingId}`);
    console.log(`✅ Retrieved Private Property listing ${listingId}`);
    return response.data;
  } catch (error) {
    console.error(
      `❌ Error retrieving Private Property listing ${listingId}:`,
      error.message,
    );
    throw error;
  }
};

/**
 * Sync Private Property listing to local database
 * @param {Object} privatePropertyData - Property data from Private Property API
 * @param {string} agentId - LaundryFlow agent ID to assign property
 */
exports.syncPropertyToDatabase = async (privatePropertyData, agentId) => {
  try {
    // Check if property already exists from Private Property
    const existingProperty = await prisma.property.findFirst({
      where: {
        privatePropertyId: privatePropertyData.id,
      },
    });

    if (existingProperty) {
      // Update existing property
      const updated = await prisma.property.update({
        where: { id: existingProperty.id },
        data: {
          address: privatePropertyData.address,
          city: privatePropertyData.city,
          postalCode: privatePropertyData.postalCode,
          propertyType: privatePropertyData.category,
          bedrooms: privatePropertyData.bedrooms,
          bathrooms: privatePropertyData.bathrooms,
          size:
            privatePropertyData.landSize || privatePropertyData.buildingSize,
          price: privatePropertyData.price,
          description: privatePropertyData.description,
          images: JSON.stringify(privatePropertyData.photos || []),
          status:
            privatePropertyData.listingStatus === "ACTIVE"
              ? "AVAILABLE"
              : "UNAVAILABLE",
          privatePropertyLastSyncedAt: new Date(),
          privatePropertyListingUrl: privatePropertyData.listingUrl,
        },
      });

      console.log(
        `✅ Updated Private Property listing ${privatePropertyData.id} in database`,
      );
      return updated;
    }

    // Create new property
    const newProperty = await prisma.property.create({
      data: {
        address: privatePropertyData.address,
        city: privatePropertyData.city,
        postalCode: privatePropertyData.postalCode,
        propertyType: privatePropertyData.category,
        bedrooms: privatePropertyData.bedrooms,
        bathrooms: privatePropertyData.bathrooms,
        size: privatePropertyData.landSize || privatePropertyData.buildingSize,
        price: privatePropertyData.price,
        description: privatePropertyData.description,
        images: JSON.stringify(privatePropertyData.photos || []),
        status:
          privatePropertyData.listingStatus === "ACTIVE"
            ? "AVAILABLE"
            : "UNAVAILABLE",
        agentId,
        privatePropertyId: privatePropertyData.id,
        privatePropertyLastSyncedAt: new Date(),
        privatePropertyListingUrl: privatePropertyData.listingUrl,
        propertySource: "PRIVATE_PROPERTY",
      },
    });

    console.log(
      `✅ Synced Private Property listing ${privatePropertyData.id} to database as ${newProperty.id}`,
    );
    return newProperty;
  } catch (error) {
    console.error(
      "❌ Error syncing Private Property listing to database:",
      error.message,
    );
    throw error;
  }
};

/**
 * Sync all Private Property listings for an agent
 * @param {string} agentId - LaundryFlow agent ID
 * @param {Object} searchFilters - Filters for Private Property search
 */
exports.syncAgentProperties = async (agentId, searchFilters = {}) => {
  try {
    console.log(`🔄 Starting Private Property sync for agent ${agentId}`);

    // Get agent info
    const agent = await prisma.user.findUnique({
      where: { id: agentId },
    });

    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    // Search Private Property with agent's search preferences
    const searchResults = await exports.searchProperties(searchFilters);

    if (!searchResults.results.length) {
      console.log("ℹ️ No properties found on Private Property");
      return { synced: 0, updated: 0, errors: 0 };
    }

    let synced = 0;
    let updated = 0;
    let errors = 0;

    // Sync each property
    for (const privatePropertyListing of searchResults.results) {
      try {
        const existingProperty = await prisma.property.findFirst({
          where: { privatePropertyId: privatePropertyListing.id },
        });

        if (existingProperty) {
          updated++;
        } else {
          synced++;
        }

        await exports.syncPropertyToDatabase(privatePropertyListing, agentId);
      } catch (syncError) {
        console.error(
          `⚠️ Error syncing listing ${privatePropertyListing.id}:`,
          syncError.message,
        );
        errors++;
      }
    }

    console.log(
      `✅ Private Property sync complete: ${synced} new, ${updated} updated, ${errors} errors`,
    );
    return { synced, updated, errors, total: searchResults.results.length };
  } catch (error) {
    console.error(
      "❌ Error syncing agent properties from Private Property:",
      error.message,
    );
    throw error;
  }
};

/**
 * Get inquiries/leads for a Private Property listing
 * @param {string} listingId - Private Property listing ID
 */
exports.getPropertyInquiries = async (listingId) => {
  try {
    const response = await privatePropertyClient.get(
      `/listings/${listingId}/inquiries`,
    );
    console.log(
      `✅ Retrieved ${response.data.length || 0} inquiries for Private Property listing ${listingId}`,
    );
    return response.data;
  } catch (error) {
    console.error(
      `❌ Error retrieving inquiries for Private Property listing ${listingId}:`,
      error.message,
    );
    throw error;
  }
};

/**
 * Sync Private Property inquiries to local database as leads
 * @param {string} laundryflowPropertyId - Local property ID
 * @param {string} privatePropertyListingId - Private Property listing ID
 */
exports.syncPropertyInquiries = async (
  laundryflowPropertyId,
  privatePropertyListingId,
) => {
  try {
    console.log(`🔄 Syncing inquiries for listing ${privatePropertyListingId}`);

    const property = await prisma.property.findUnique({
      where: { id: laundryflowPropertyId },
    });

    if (!property) {
      throw new Error(`Property ${laundryflowPropertyId} not found`);
    }

    // Get inquiries from Private Property
    const inquiries = await exports.getPropertyInquiries(
      privatePropertyListingId,
    );

    if (!inquiries.length) {
      console.log("ℹ️ No new inquiries on Private Property");
      return { synced: 0, errors: 0 };
    }

    let synced = 0;
    let errors = 0;

    // Sync each inquiry as a lead
    for (const inquiry of inquiries) {
      try {
        // Check if inquiry already exists
        const existingLead = await prisma.propertyLead.findFirst({
          where: {
            propertyId: laundryflowPropertyId,
            customerEmail: inquiry.email,
          },
        });

        if (!existingLead) {
          await prisma.propertyLead.create({
            data: {
              propertyId: laundryflowPropertyId,
              customerName: inquiry.name,
              customerEmail: inquiry.email,
              customerPhone: inquiry.phone,
              status: "NEW",
              source: "PRIVATE_PROPERTY",
              notes: `Inquiry from Private Property on ${new Date().toISOString()}. Message: ${inquiry.message}`,
              scoreValue: 0,
              privatePropertyInquiryId: inquiry.id,
            },
          });
          synced++;
        }
      } catch (inquiryError) {
        console.error(`⚠️ Error syncing inquiry:`, inquiryError.message);
        errors++;
      }
    }

    console.log(
      `✅ Inquiries sync complete: ${synced} new leads, ${errors} errors`,
    );
    return { synced, errors };
  } catch (error) {
    console.error(
      "❌ Error syncing property inquiries from Private Property:",
      error.message,
    );
    throw error;
  }
};

/**
 * Update listing status on Private Property
 * @param {string} laundryflowPropertyId - Local property ID
 * @param {string} status - New status (ACTIVE, INACTIVE, SOLD, RENTED)
 */
exports.updateListingStatus = async (laundryflowPropertyId, status) => {
  try {
    const property = await prisma.property.findUnique({
      where: { id: laundryflowPropertyId },
    });

    if (!property || !property.privatePropertyId) {
      throw new Error(
        "Property not from Private Property or privatePropertyId not set",
      );
    }

    const statusMap = {
      AVAILABLE: "ACTIVE",
      RENTED: "RENTED",
      SOLD: "SOLD",
      UNAVAILABLE: "INACTIVE",
    };

    const privatePropertyStatus = statusMap[status] || "INACTIVE";

    const response = await privatePropertyClient.patch(
      `/listings/${property.privatePropertyId}`,
      {
        listingStatus: privatePropertyStatus,
      },
    );

    console.log(
      `✅ Updated Private Property listing ${property.privatePropertyId} status to ${privatePropertyStatus}`,
    );
    return response.data;
  } catch (error) {
    console.error(
      "❌ Error updating listing status on Private Property:",
      error.message,
    );
    throw error;
  }
};

/**
 * Get agent's profile from Private Property
 * @param {string} agentEmail - Agent's email on Private Property
 */
exports.getAgentProfile = async (agentEmail) => {
  try {
    const response = await privatePropertyClient.get(`/agents/${agentEmail}`);
    console.log(`✅ Retrieved agent profile for ${agentEmail}`);
    return response.data;
  } catch (error) {
    console.error(`❌ Error retrieving agent profile:`, error.message);
    throw error;
  }
};

module.exports = exports;
