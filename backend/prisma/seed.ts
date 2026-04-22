import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const businessName = "LaundryFlow Seed Business";
  const customerPhone = "+27111111111";
  const driverPhone = "+27222222222";
  const stylistPhone = "+27333333333";

  const existingBusiness = await prisma.business.findFirst({
    where: { name: businessName },
  });

  const business =
    existingBusiness ||
    (await prisma.business.create({
      data: { name: businessName },
    }));

  const customer = await prisma.user.upsert({
    where: { phone: customerPhone },
    update: {
      name: "Seed Customer",
      role: "CUSTOMER",
      businesses: { connect: { id: business.id } },
    },
    create: {
      name: "Seed Customer",
      phone: customerPhone,
      email: "seed.customer@laundryflow.local",
      password: "seedpass",
      role: "CUSTOMER",
      businesses: { connect: { id: business.id } },
    },
  });

  const driverUser = await prisma.user.upsert({
    where: { phone: driverPhone },
    update: {
      name: "Seed Driver",
      role: "DRIVER",
      businesses: { connect: { id: business.id } },
    },
    create: {
      name: "Seed Driver",
      phone: driverPhone,
      email: "seed.driver@laundryflow.local",
      password: "seedpass",
      role: "DRIVER",
      businesses: { connect: { id: business.id } },
    },
  });

  let driver = await prisma.driver.findFirst({
    where: {
      users: {
        some: { id: driverUser.id },
      },
    },
  });

  if (!driver) {
    driver = await prisma.driver.create({
      data: {
        users: {
          connect: { id: driverUser.id },
        },
      },
    });
  }

  const stylistUser = await prisma.user.upsert({
    where: { phone: stylistPhone },
    update: {
      name: "Seed Stylist",
      role: "STYLIST",
      businesses: { connect: { id: business.id } },
    },
    create: {
      name: "Seed Stylist",
      phone: stylistPhone,
      email: "seed.stylist@laundryflow.local",
      password: "seedpass",
      role: "STYLIST",
      businesses: { connect: { id: business.id } },
    },
  });

  const stylist = await prisma.stylist.upsert({
    where: { userId: stylistUser.id },
    update: {
      specialties: JSON.stringify(["HAIR_STYLING", "MAKEUP"]),
      bio: "Seed stylist profile",
      yearsExperience: 5,
      isAvailable: true,
    },
    create: {
      userId: stylistUser.id,
      specialties: JSON.stringify(["HAIR_STYLING", "MAKEUP"]),
      bio: "Seed stylist profile",
      yearsExperience: 5,
      isAvailable: true,
    },
  });

  const beautyService = await prisma.beautyService.upsert({
    where: { serviceType: "HAIR_STYLING" },
    update: {
      name: "Signature Hair Styling",
      basePrice: 350,
      estimatedTime: 90,
      isActive: true,
    },
    create: {
      name: "Signature Hair Styling",
      serviceType: "HAIR_STYLING",
      description: "Wash, blow-dry and style",
      basePrice: 350,
      estimatedTime: 90,
      isActive: true,
    },
  });

  const order = await prisma.order.create({
    data: {
      customerId: customer.id,
      businessId: business.id,
      pickupAddress: "123 Seed Street",
      pickupTime: new Date(),
      status: "COMPLETED",
      isPaid: true,
      paidAt: new Date(),
      totalAmount: 120,
      price: 120,
      driverId: driver.id,
      service: "WASH_FOLD",
      notes: "Seed order",
    },
  });

  await prisma.orderRating.create({
    data: {
      orderId: order.id,
      customerId: customer.id,
      driverId: driver.id,
      rating: 5,
      comment: "Great service",
      wouldRecommend: true,
    },
  });

  await prisma.booking.create({
    data: {
      customerId: customer.id,
      stylistId: stylist.id,
      serviceId: beautyService.id,
      bookingDate: new Date(),
      bookingTime: "10:00",
      status: "CONFIRMED",
      totalAmount: beautyService.basePrice,
      isPaid: true,
      paidAt: new Date(),
      notes: "Seed beauty booking",
    },
  });

  await prisma.loyaltyTransaction.create({
    data: {
      userId: customer.id,
      points: 100,
    },
  });

  console.log("Seed completed for current schema models.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
