// Mapping logic for PrivateProperty feed to DB model
import prisma from "../client/prisma";

export async function upsertPropertyFromFeed(feedItem: any) {
  // Map feed fields to Property model
  const propertyId = feedItem.id || feedItem.PropertyID || feedItem.property_id;
  if (!propertyId) throw new Error("Missing property ID in feed item");
  const priceValue = feedItem.price ? Number(feedItem.price) : 0;

  await prisma.property.upsert({
    where: { privatePropertyId: propertyId },
    update: {
      address: feedItem.address || feedItem.Address,
      city: feedItem.city || feedItem.City,
      postalCode: feedItem.postalCode || feedItem.PostalCode,
      propertyType: feedItem.propertyType || feedItem.PropertyType,
      bedrooms: feedItem.bedrooms ? Number(feedItem.bedrooms) : undefined,
      bathrooms: feedItem.bathrooms ? Number(feedItem.bathrooms) : undefined,
      size: feedItem.size ? Number(feedItem.size) : undefined,
      price: priceValue,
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
      price: priceValue,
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
