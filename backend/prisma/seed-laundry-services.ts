import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  // Find or create a business
  let business = await prisma.business.findFirst({
    where: { name: "FreshClean Laundry" },
  });
  if (!business) {
    business = await prisma.business.create({
      data: {
        name: "FreshClean Laundry",
        location: "Johannesburg",
        city: "Johannesburg",
        phone: "27821234567",
        vertical: "LAUNDRY",
        whatsappPhone: "27821234567",
      },
    });
  }

  // Upsert laundry services
  await prisma.laundryService.upsert({
    where: {
      businessId_templateName: {
        businessId: business.id,
        templateName: "WASH_FOLD",
      },
    },
    update: {},
    create: {
      businessId: business.id,
      name: "Wash & Fold",
      serviceType: "WASH_FOLD",
      basePrice: 30,
      estimatedTime: 120,
      icon: "🧺",
      templateName: "WASH_FOLD",
    },
  });
  await prisma.laundryService.upsert({
    where: {
      businessId_templateName: {
        businessId: business.id,
        templateName: "IRONING",
      },
    },
    update: {},
    create: {
      businessId: business.id,
      name: "Ironing",
      serviceType: "IRONING",
      basePrice: 25,
      estimatedTime: 90,
      icon: "🧼",
      templateName: "IRONING",
    },
  });
  await prisma.laundryService.upsert({
    where: {
      businessId_templateName: {
        businessId: business.id,
        templateName: "COMBO",
      },
    },
    update: {},
    create: {
      businessId: business.id,
      name: "Combo",
      serviceType: "WASH_FOLD",
      basePrice: 50,
      estimatedTime: 180,
      icon: "🧺🧼",
      templateName: "COMBO",
    },
  });

  console.log("Seeded laundry services for FreshClean Laundry.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
