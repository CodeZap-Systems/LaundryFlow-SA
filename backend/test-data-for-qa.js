/**
 * Test Data Generation for QA Testing
 * Generates realistic sample data for current Prisma schema.
 *
 * Usage: node test-data-for-qa.js
 */

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function generateTestData() {
  console.log("Generating test data for QA...\n");

  try {
    const businessName = "LaundryFlow QA Business";
    const business =
      (await prisma.business.findFirst({ where: { name: businessName } })) ||
      (await prisma.business.create({ data: { name: businessName } }));

    const operator = await prisma.user.upsert({
      where: { phone: "+27821234567" },
      update: {
        name: "QA Operator",
        role: "OPERATOR",
        businesses: { connect: { id: business.id } },
      },
      create: {
        name: "QA Operator",
        phone: "+27821234567",
        email: "qa.operator@laundryflow.local",
        password: await bcrypt.hash("laundry123456", 10),
        role: "OPERATOR",
        address: "25 Business Park, Johannesburg",
        businesses: { connect: { id: business.id } },
      },
    });

    const driverUser = await prisma.user.upsert({
      where: { phone: "+27831234567" },
      update: {
        name: "QA Driver",
        role: "DRIVER",
        businesses: { connect: { id: business.id } },
      },
      create: {
        name: "QA Driver",
        phone: "+27831234567",
        email: "qa.driver@laundryflow.local",
        password: await bcrypt.hash("laundry123456", 10),
        role: "DRIVER",
        businesses: { connect: { id: business.id } },
      },
    });

    let driver = await prisma.driver.findFirst({
      where: { users: { some: { id: driverUser.id } } },
    });

    if (!driver) {
      driver = await prisma.driver.create({
        data: { users: { connect: { id: driverUser.id } } },
      });
    }

    const customers = [
      {
        name: "Alice Johnson",
        phone: "+27761234567",
        email: "alice.qa@laundryflow.local",
        address: "45 Main St, Johannesburg",
      },
      {
        name: "Bob Wilson",
        phone: "+27762234567",
        email: "bob.qa@laundryflow.local",
        address: "123 Park Ave, Pretoria",
      },
      {
        name: "Carol Smith",
        phone: "+27763234567",
        email: "carol.qa@laundryflow.local",
        address: "78 Oak Road, Sandton",
      },
    ];

    let createdOrders = 0;

    for (const c of customers) {
      const customer = await prisma.user.upsert({
        where: { phone: c.phone },
        update: {
          name: c.name,
          role: "CUSTOMER",
          address: c.address,
          businesses: { connect: { id: business.id } },
        },
        create: {
          name: c.name,
          phone: c.phone,
          email: c.email,
          password: await bcrypt.hash("customer123", 10),
          role: "CUSTOMER",
          address: c.address,
          businesses: { connect: { id: business.id } },
        },
      });

      const statuses = ["PENDING", "PICKUP_SCHEDULED", "COMPLETED"];
      for (const status of statuses) {
        await prisma.order.create({
          data: {
            customerId: customer.id,
            businessId: business.id,
            driverId: driver.id,
            pickupAddress: c.address,
            deliveryAddress: c.address,
            pickupTime: new Date(),
            service: "WASH_FOLD",
            price: 120,
            totalAmount: 120,
            status,
            isPaid: status !== "PENDING",
            paidAt: status !== "PENDING" ? new Date() : null,
          },
        });
        createdOrders += 1;
      }
    }

    console.log("Test data generation complete.");
    console.log(`Business: ${business.name}`);
    console.log(`Operator: ${operator.phone}`);
    console.log(`Driver user: ${driverUser.phone}`);
    console.log(`Orders created: ${createdOrders}`);
  } catch (error) {
    console.error("Error generating test data:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

generateTestData();
