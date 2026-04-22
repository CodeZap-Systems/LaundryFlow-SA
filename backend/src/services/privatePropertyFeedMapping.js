"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.upsertPropertyFromFeed = upsertPropertyFromFeed;
// Mapping logic for PrivateProperty feed to DB model
const prisma_1 = __importDefault(require("../client/prisma"));
async function upsertPropertyFromFeed(feedItem) {
    // Map feed fields to Property model
    const propertyId = feedItem.id || feedItem.PropertyID || feedItem.property_id;
    if (!propertyId)
        throw new Error("Missing property ID in feed item");
    await prisma_1.default.property.upsert({
        where: { privatePropertyId: propertyId },
        update: {
            address: feedItem.address || feedItem.Address,
            city: feedItem.city || feedItem.City,
            postalCode: feedItem.postalCode || feedItem.PostalCode,
            propertyType: feedItem.propertyType || feedItem.PropertyType,
            bedrooms: feedItem.bedrooms ? Number(feedItem.bedrooms) : undefined,
            bathrooms: feedItem.bathrooms ? Number(feedItem.bathrooms) : undefined,
            size: feedItem.size ? Number(feedItem.size) : undefined,
            price: feedItem.price ? Number(feedItem.price) : undefined,
            description: feedItem.description || feedItem.Description,
            images: feedItem.images ? JSON.stringify(feedItem.images) : undefined,
            status: feedItem.status || "AVAILABLE",
            propertySource: "PRIVATE_PROPERTY",
            privatePropertyLastSyncedAt: new Date(),
            privatePropertyListingUrl: feedItem.listingUrl || feedItem.ListingUrl,
            updatedAt: new Date(),
        },
        create: {
            address: feedItem.address || feedItem.Address,
            city: feedItem.city || feedItem.City,
            postalCode: feedItem.postalCode || feedItem.PostalCode,
            propertyType: feedItem.propertyType || feedItem.PropertyType,
            bedrooms: feedItem.bedrooms ? Number(feedItem.bedrooms) : undefined,
            bathrooms: feedItem.bathrooms ? Number(feedItem.bathrooms) : undefined,
            size: feedItem.size ? Number(feedItem.size) : undefined,
            price: feedItem.price ? Number(feedItem.price) : undefined,
            description: feedItem.description || feedItem.Description,
            images: feedItem.images ? JSON.stringify(feedItem.images) : undefined,
            status: feedItem.status || "AVAILABLE",
            propertySource: "PRIVATE_PROPERTY",
            privatePropertyId: propertyId,
            privatePropertyLastSyncedAt: new Date(),
            privatePropertyListingUrl: feedItem.listingUrl || feedItem.ListingUrl,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
    });
}
//# sourceMappingURL=privatePropertyFeedMapping.js.map