const axios = require("axios");
const prisma = require("../client/prisma");

const ADDPROP_BASE_URL =
  process.env.ADDPROP_BASE_URL || "https://addprop.co.za/api/v1";

const addpropClient = axios.create({
  baseURL: ADDPROP_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

addpropClient.interceptors.request.use((config) => {
  const apiKey = process.env.ADDPROP_API_KEY;
  if (apiKey) {
    config.headers["X-API-Key"] = apiKey;
    config.headers["Authorization"] = `Bearer ${apiKey}`;
  }
  return config;
});

exports.searchProperties = async (filters = {}) => {
  try {
    const params = {
      type: "residential",
      page: filters.page || 1,
      pageSize: filters.pageSize || 20,
      ...(filters.keyword && { q: filters.keyword }),
      ...(filters.propertyType && { propertyType: filters.propertyType }),
      ...(filters.minPrice && { minPrice: filters.minPrice }),
      ...(filters.maxPrice && { maxPrice: filters.maxPrice }),
      ...(filters.minBedrooms && { bedrooms: filters.minBedrooms }),
      ...(filters.city && { city: filters.city }),
    };

    const response = await addpropClient.get("/rentals", { params });
    const payload = response.data || {};
    const listings = payload.results || payload.listings || payload.data || [];

    return {
      results: listings,
      totalCount: payload.totalCount || payload.total || listings.length,
      page: payload.page || params.page,
      pageSize: payload.pageSize || params.pageSize,
    };
  } catch (error) {
    throw new Error(error?.response?.data?.message || error.message);
  }
};

exports.syncPropertyToDatabase = async (addpropData, agentId) => {
  const externalId = String(addpropData.id || addpropData.listingId || "");
  if (!externalId) {
    throw new Error("Missing AddProp listing ID");
  }

  const mapped = {
    address: addpropData.address || addpropData.title || "Unknown address",
    city: addpropData.city || addpropData.suburb || "Unknown city",
    postalCode: addpropData.postalCode || null,
    propertyType: addpropData.propertyType || addpropData.type || "APARTMENT",
    bedrooms: addpropData.bedrooms ? Number(addpropData.bedrooms) : null,
    bathrooms: addpropData.bathrooms ? Number(addpropData.bathrooms) : null,
    size: addpropData.size ? Number(addpropData.size) : null,
    price: Number(addpropData.price || 0),
    description: addpropData.description || null,
    images: addpropData.images ? JSON.stringify(addpropData.images) : null,
    status: addpropData.status || "AVAILABLE",
    agentId,
    propertySource: "ADDPROP",
    addpropId: externalId,
    addpropLastSyncedAt: new Date(),
    addpropListingUrl:
      addpropData.listingUrl ||
      addpropData.url ||
      `https://addprop.co.za/rentals/${externalId}`,
  };

  const existing = await prisma.property.findFirst({
    where: { addpropId: externalId },
  });

  if (existing) {
    return prisma.property.update({
      where: { id: existing.id },
      data: mapped,
    });
  }

  return prisma.property.create({
    data: mapped,
  });
};

exports.syncAgentProperties = async (agentId, searchFilters = {}) => {
  const searchResults = await exports.searchProperties(searchFilters);
  if (!searchResults.results.length) {
    return { synced: 0, updated: 0, errors: 0, total: 0 };
  }

  let synced = 0;
  let updated = 0;
  let errors = 0;

  for (const listing of searchResults.results) {
    try {
      const externalId = String(listing.id || listing.listingId || "");
      if (!externalId) {
        errors++;
        continue;
      }

      const existing = await prisma.property.findFirst({
        where: { addpropId: externalId },
      });

      if (existing) {
        updated++;
      } else {
        synced++;
      }

      await exports.syncPropertyToDatabase(listing, agentId);
    } catch (error) {
      errors++;
    }
  }

  return {
    synced,
    updated,
    errors,
    total: searchResults.results.length,
  };
};

exports.syncPropertyLeads = async () => {
  return { synced: 0, errors: 0 };
};
