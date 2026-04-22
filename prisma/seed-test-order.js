"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Seed script for test order ZL-28491
// Run with: npx ts-node prisma/seed-test-order.ts
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    const businessName = "LaundryFlow Seed Business";
    const existingBusiness = await prisma.business.findFirst({
        where: { name: businessName },
    });
    const business = existingBusiness ||
        (await prisma.business.create({
            data: { name: businessName },
        }));
    const customer = await prisma.user.upsert({
        where: { phone: "27820000000" },
        update: {
            name: "Test User",
            role: "CUSTOMER",
            businesses: { connect: { id: business.id } },
        },
        create: {
            name: "Test User",
            phone: "27820000000",
            email: "testuser@example.com",
            password: "testpass",
            role: "CUSTOMER",
            businesses: { connect: { id: business.id } },
        },
    });
    await prisma.order.create({
        data: {
            customerId: customer.id,
            businessId: business.id,
            pickupAddress: "12 Acacia Road, Northcliff",
            pickupTime: new Date(),
            status: "COMPLETED",
            isPaid: true,
            paidAt: new Date(),
            totalAmount: 225,
            notes: "Seed test order ZL-28491",
            service: "WASH_FOLD",
        },
    });
    console.log("Seeded test customer and order for current schema.");
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed-test-order.js.map