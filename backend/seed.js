const prisma = require("./src/client");
const bcrypt = require("bcryptjs");

async function seedDatabase() {
  console.log("🌱 Seeding database with test data...\n");

  try {
    // Clear existing data (optional - comment out if you want to keep data)
    console.log("Clearing existing data...");
    // ServiceFlow data
    await prisma.serviceReview.deleteMany({});
    await prisma.serviceAppointment.deleteMany({});
    await prisma.serviceSchedule.deleteMany({});
    await prisma.serviceCategory.deleteMany({});
    await prisma.serviceProvider.deleteMany({});
    // BeautyFlow data
    await prisma.review.deleteMany({});
    await prisma.booking.deleteMany({});
    await prisma.availabilitySlot.deleteMany({});
    await prisma.beautyService.deleteMany({});
    await prisma.stylist.deleteMany({});
    // LaundryFlow data
    await prisma.order.deleteMany({});
    await prisma.driver.deleteMany({});
    await prisma.smsLog.deleteMany({});
    await prisma.loyaltyTransaction.deleteMany({});
    await prisma.user.deleteMany({});
    console.log("✅ Cleared existing data\n");

    // Hash passwords
    const adminPassword = await bcrypt.hash("admin123456", 10);
    const customerPassword = await bcrypt.hash("customer123456", 10);
    const driverPassword = await bcrypt.hash("driver123456", 10);

    // 1. Create Admin User
    console.log("Creating admin user...");
    const admin = await prisma.user.create({
      data: {
        name: "Admin User",
        phone: "+27100000000",
        email: "admin@laundryflow.co.za",
        password: adminPassword,
        role: "ADMIN",
        address: "100 Admin Street, Johannesburg",
        loyaltyPoints: 0,
        smsOnly: false,
      },
    });
    console.log(`✅ Admin created: ${admin.id}\n`);

    // 2. Create Test Customers
    console.log("Creating customer users...");
    const customers = [];
    for (let i = 1; i <= 5; i++) {
      const customer = await prisma.user.create({
        data: {
          name: `Customer ${i}`,
          phone: `+2781000000${String(i).padStart(2, "0")}`,
          email: `customer${i}@example.com`,
          password: customerPassword,
          role: "CUSTOMER",
          address: `${100 + i * 10} Street ${i}, Johannesburg`,
          loyaltyPoints: 100 + i * 50,
          loyaltyTier: i % 2 === 0 ? "SILVER" : "BRONZE",
          smsOnly: false,
        },
      });
      customers.push(customer);
      console.log(`  ✅ Customer ${i}: ${customer.id}`);
    }
    console.log("");

    // 3. Create Test Drivers
    console.log("Creating driver users and driver records...");
    const drivers = [];
    const driverNames = [
      { name: "John Driver", vehicle: "Toyota Hiace" },
      { name: "Sarah Driver", vehicle: "Ford Transit" },
      { name: "Mike Driver", vehicle: "Isuzu NQR" },
    ];

    for (let i = 0; i < driverNames.length; i++) {
      const driverUser = await prisma.user.create({
        data: {
          name: driverNames[i].name,
          phone: `+2781900000${String(i + 1).padStart(2, "0")}`,
          email: `driver${i + 1}@laundryflow.co.za`,
          password: driverPassword,
          role: "DRIVER",
          address: `${200 + i * 20} Driver Road, Johannesburg`,
          smsOnly: false,
        },
      });

      const driverRecord = await prisma.driver.create({
        data: {
          userId: driverUser.id,
          vehicleType: driverNames[i].vehicle,
          isAvailable: i === 0 ? true : false,
        },
      });
      drivers.push(driverRecord);
      console.log(
        `  ✅ Driver ${i + 1}: ${driverRecord.id} (User: ${driverUser.id})`,
      );
    }
    console.log("");

    // 4. Create Test Orders
    console.log("Creating test orders...");
    const statuses = [
      "PENDING",
      "PICKUP_SCHEDULED",
      "WASHING",
      "READY",
      "OUT_FOR_DELIVERY",
      "COMPLETED",
    ];
    const services = ["WASH_FOLD", "IRONING", "DRY_CLEANING"];

    const orders = [];
    for (let i = 0; i < 10; i++) {
      const customer = customers[i % customers.length];
      const status = statuses[i % statuses.length];
      const serviceType = services[i % services.length];
      const price = 150 + i * 50;

      const order = await prisma.order.create({
        data: {
          customerId: customer.id,
          pickupAddress: `${100 + i * 5} Test Street, Johannesburg`,
          pickupTime: new Date(Date.now() + i * 24 * 60 * 60 * 1000),
          weightEstimate: 5 + i,
          price: price,
          totalAmount: price,
          status: status,
          service: serviceType,
          driverId:
            status !== "PENDING" && status !== "PICKUP_SCHEDULED"
              ? drivers[i % drivers.length].id
              : null,
          completedAt:
            status === "COMPLETED"
              ? new Date(Date.now() - (10 - i) * 60 * 60 * 1000)
              : null,
          items: {
            create: [
              {
                serviceType: serviceType,
                quantity: 5 + i,
                price: price,
              },
            ],
          },
        },
        include: { items: true },
      });
      orders.push(order);
      console.log(`  ✅ Order ${i + 1}: ${order.id} (Status: ${status})`);
    }
    console.log("");

    // 5. Create Loyalty Transactions
    console.log("Creating loyalty transactions...");
    for (let i = 0; i < 3; i++) {
      await prisma.loyaltyTransaction.create({
        data: {
          userId: customers[i].id,
          orderId: orders[i].id,
          points: 100 + i * 50,
          type: "EARNED",
          description: `Points earned from order #${orders[i].id.substring(0, 8)}`,
        },
      });
      console.log(`  ✅ Transaction for Customer ${i + 1}`);
    }
    console.log("");

    // 6. Create Beauty Services
    console.log("Creating beauty services...");
    const beautyServices = await Promise.all([
      prisma.beautyService.create({
        data: {
          name: "Hair Cut",
          serviceType: "HAIR_CUT",
          description: "Professional hair cutting with styling",
          basePrice: 250,
          estimatedTime: 45,
        },
      }),
      prisma.beautyService.create({
        data: {
          name: "Hair Styling",
          serviceType: "HAIR_STYLING",
          description: "Professional hair styling",
          basePrice: 300,
          estimatedTime: 60,
        },
      }),
      prisma.beautyService.create({
        data: {
          name: "Manicure",
          serviceType: "NAIL_MANICURE",
          description: "Hand and nail care",
          basePrice: 150,
          estimatedTime: 45,
        },
      }),
      prisma.beautyService.create({
        data: {
          name: "Pedicure",
          serviceType: "NAIL_PEDICURE",
          description: "Foot and nail care",
          basePrice: 200,
          estimatedTime: 60,
        },
      }),
      prisma.beautyService.create({
        data: {
          name: "Makeup",
          serviceType: "MAKEUP",
          description: "Professional makeup application",
          basePrice: 350,
          estimatedTime: 60,
        },
      }),
      prisma.beautyService.create({
        data: {
          name: "Facial Treatment",
          serviceType: "FACIAL",
          description: "Skin care and facial treatment",
          basePrice: 400,
          estimatedTime: 90,
        },
      }),
    ]);
    beautyServices.forEach((service, idx) => {
      console.log(
        `  ✅ Service ${idx + 1}: ${service.name} (${service.basePrice} ZAR)`,
      );
    });
    console.log("");

    // 7. Create Stylists
    console.log("Creating stylist users and profiles...");
    const stylistNames = [
      {
        name: "Amara Styles",
        specialties: ["HAIR_CUT", "HAIR_STYLING", "MAKEUP"],
      },
      { name: "Zara Beauty", specialties: ["MAKEUP", "FACIAL"] },
      { name: "Nina Nails", specialties: ["NAIL_MANICURE", "NAIL_PEDICURE"] },
    ];

    const stylists = [];
    for (let i = 0; i < stylistNames.length; i++) {
      const stylistUser = await prisma.user.create({
        data: {
          name: stylistNames[i].name,
          phone: `+2782500000${String(i + 1).padStart(2, "0")}`,
          email: `stylist${i + 1}@beautyflow.co.za`,
          password: await bcrypt.hash("stylist123456", 10),
          role: "STYLIST",
          address: `${300 + i * 10} Style Avenue, Johannesburg`,
          smsOnly: false,
        },
      });

      const stylist = await prisma.stylist.create({
        data: {
          userId: stylistUser.id,
          specialties: JSON.stringify(stylistNames[i].specialties),
          bio: `Professional beautician with ${5 + i} years of experience`,
          yearsExperience: 5 + i,
          isAvailable: true,
          rating: 4.5 + i * 0.3,
          totalReviews: 20 + i * 10,
        },
      });
      stylists.push(stylist);
      console.log(`  ✅ Stylist ${i + 1}: ${stylistUser.name} (${stylist.id})`);
    }
    console.log("");

    // 8. Create Availability Slots
    console.log("Creating availability slots...");
    for (const stylist of stylists) {
      const days = [1, 2, 3, 4, 5]; // Monday-Friday
      for (const day of days) {
        await prisma.availabilitySlot.create({
          data: {
            stylistId: stylist.id,
            dayOfWeek: day,
            startTime: "09:00",
            endTime: "17:00",
          },
        });
      }
      console.log(`  ✅ Availability slots for ${stylist.id.substring(0, 8)}`);
    }
    console.log("");

    // 9. Create Sample Bookings
    console.log("Creating sample bookings...");
    const bookingStatuses = ["PENDING", "CONFIRMED", "COMPLETED"];
    const sampleBookings = [];

    for (let i = 0; i < 5; i++) {
      const booking = await prisma.booking.create({
        data: {
          customerId: customers[i].id,
          stylistId: stylists[i % stylists.length].id,
          serviceId: beautyServices[i % beautyServices.length].id,
          bookingDate: new Date(Date.now() + i * 24 * 60 * 60 * 1000),
          bookingTime: "10:00",
          status: bookingStatuses[i % bookingStatuses.length],
          totalAmount: beautyServices[i % beautyServices.length].basePrice,
          depositAmount:
            beautyServices[i % beautyServices.length].basePrice * 0.5,
          isPaid: i % 2 === 0,
          completedAt:
            i % 2 === 0
              ? new Date(Date.now() - (5 - i) * 24 * 60 * 60 * 1000)
              : null,
        },
      });
      sampleBookings.push(booking);
      console.log(`  ✅ Booking ${i + 1}: ${booking.id}`);
    }
    console.log("");

    // 10. Create Reviews
    console.log("Creating reviews...");
    for (let i = 0; i < 3; i++) {
      const completedBooking = sampleBookings.filter(
        (b) => b.status === "COMPLETED",
      )[i];
      if (completedBooking) {
        await prisma.review.create({
          data: {
            bookingId: completedBooking.id,
            customerId: completedBooking.customerId,
            stylistId: completedBooking.stylistId,
            rating: 4 + Math.random(),
            comment: "Great service and professional!",
          },
        });
        console.log(`  ✅ Review for booking ${i + 1}`);
      }
    }
    console.log("");

    // 11. Create ServiceFlow Providers
    console.log("Creating service providers...");
    const serviceProviders = [];
    const providerData = [
      {
        name: "John Plumbing Pro",
        email: "john.plumber@serviceflow.co.za",
        hourlyRate: 350,
        yearsExperience: 12,
        bio: "Expert plumber with 12 years of experience. Specializes in residential installations.",
        categories: ["PLUMBING"],
        certifications: ["Licensed Plumber", "Water Installation Certificate"],
      },
      {
        name: "Electrical Experts Team",
        email: "electric@serviceflow.co.za",
        hourlyRate: 450,
        yearsExperience: 15,
        bio: "Professional electricians for all your electrical needs.",
        categories: ["ELECTRICAL"],
        certifications: ["ECITB Certified", "Building Regulations Approved"],
      },
      {
        name: "Carpentry Masters",
        email: "carpentry@serviceflow.co.za",
        hourlyRate: 400,
        yearsExperience: 10,
        bio: "Custom carpentry and woodworking solutions for your home.",
        categories: ["CARPENTRY"],
        certifications: ["Master Carpenter", "Furniture Design"],
      },
      {
        name: "CleanPro Services",
        email: "cleanpro@serviceflow.co.za",
        hourlyRate: 250,
        yearsExperience: 8,
        bio: "Professional cleaning services for homes and offices.",
        categories: ["CLEANING"],
        certifications: ["Cleaning Services License"],
      },
      {
        name: "HVAC Specialists",
        email: "hvac@serviceflow.co.za",
        hourlyRate: 500,
        yearsExperience: 14,
        bio: "Air conditioning and heating system experts.",
        categories: ["HVAC"],
        certifications: ["HVAC License", "EPA Certified"],
      },
    ];

    for (let i = 0; i < providerData.length; i++) {
      const providerPassword = await bcrypt.hash("provider123456", 10);
      const providerUser = await prisma.user.create({
        data: {
          name: providerData[i].name,
          email: providerData[i].email,
          phone: `+2783600000${String(i + 1).padStart(2, "0")}`,
          password: providerPassword,
          role: "SERVICE_PROVIDER",
          smsOnly: false,
        },
      });

      const provider = await prisma.serviceProvider.create({
        data: {
          userId: providerUser.id,
          serviceCategories: JSON.stringify(providerData[i].categories),
          hourlyRate: providerData[i].hourlyRate,
          yearsExperience: providerData[i].yearsExperience,
          bio: providerData[i].bio,
          certifications: JSON.stringify(providerData[i].certifications),
          isAvailable: true,
          rating: 0,
          totalReviews: 0,
        },
      });
      serviceProviders.push(provider);
      console.log(`  ✅ Provider ${i + 1}: ${provider.id}`);
    }
    console.log("");

    // 12. Create Service Categories
    console.log("Creating service categories...");
    const serviceCategoryData = [
      { name: "Plumbing Services", serviceType: "PLUMBING", time: 60 },
      { name: "Electrical Services", serviceType: "ELECTRICAL", time: 120 },
      { name: "Carpentry Services", serviceType: "CARPENTRY", time: 180 },
      { name: "Cleaning Services", serviceType: "CLEANING", time: 90 },
      { name: "HVAC Services", serviceType: "HVAC", time: 150 },
      { name: "Appliance Repair", serviceType: "APPLIANCE_REPAIR", time: 90 },
      { name: "Tutoring Services", serviceType: "TUTORING", time: 60 },
      { name: "Consulting Services", serviceType: "CONSULTING", time: 120 },
      { name: "Maintenance Services", serviceType: "MAINTENANCE", time: 120 },
    ];

    const serviceCategories = [];
    for (const catData of serviceCategoryData) {
      const category = await prisma.serviceCategory.create({
        data: {
          name: catData.name,
          serviceType: catData.serviceType,
          estimatedTime: catData.time,
        },
      });
      serviceCategories.push(category);
      console.log(`  ✅ Category: ${category.name}`);
    }
    console.log("");

    // 13. Create Service Schedules for Providers
    console.log("Creating provider schedules...");
    for (let p = 0; p < serviceProviders.length; p++) {
      for (let day = 1; day <= 5; day++) {
        // Monday to Friday
        await prisma.serviceSchedule.create({
          data: {
            providerId: serviceProviders[p].id,
            dayOfWeek: day,
            startTime: "08:00",
            endTime: "17:00",
          },
        });
      }
      console.log(`  ✅ Schedules created for provider ${p + 1}`);
    }
    console.log("");

    // 14. Create Sample Service Appointments
    console.log("Creating service appointments...");
    const appointmentStatuses = [
      "PENDING",
      "CONFIRMED",
      "IN_PROGRESS",
      "COMPLETED",
    ];
    for (let i = 0; i < 5; i++) {
      const appointment = await prisma.serviceAppointment.create({
        data: {
          customerId: customers[i % customers.length].id,
          providerId: serviceProviders[i % serviceProviders.length].id,
          categoryId: serviceCategories[i % serviceCategories.length].id,
          appointmentDate: new Date(Date.now() + i * 24 * 60 * 60 * 1000),
          appointmentTime: "10:00",
          status: appointmentStatuses[i % appointmentStatuses.length],
          location: `${100 + i * 10} Service Street, Johannesburg`,
          estimatedCost:
            serviceProviders[i % serviceProviders.length].hourlyRate,
          isPaid: i % 2 === 0,
          description: `Service appointment for ${serviceCategories[i % serviceCategories.length].name}`,
        },
      });
      console.log(`  ✅ Appointment ${i + 1}: ${appointment.id}`);
    }
    console.log("");

    // 15. Create Service Reviews
    console.log("Creating service reviews...");
    const serviceAppointments = await prisma.serviceAppointment.findMany({
      where: { status: "COMPLETED" },
      take: 3,
    });

    for (let i = 0; i < serviceAppointments.length; i++) {
      const appointment = serviceAppointments[i];
      const review = await prisma.serviceReview.create({
        data: {
          appointmentId: appointment.id,
          customerId: appointment.customerId,
          providerId: appointment.providerId,
          rating: 4 + Math.random(),
          comment: "Professional and timely service, highly recommended!",
        },
      });

      // Update provider rating
      const allReviews = await prisma.serviceReview.findMany({
        where: { providerId: appointment.providerId },
      });
      const avgRating =
        allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
      await prisma.serviceProvider.update({
        where: { id: appointment.providerId },
        data: {
          rating: avgRating,
          totalReviews: allReviews.length,
        },
      });
      console.log(`  ✅ Service review ${i + 1}`);
    }
    console.log("");

    // Summary
    console.log("✨ Database seeding completed successfully!\n");
    console.log("📊 CREATED:");
    console.log(`  • 1 Admin user (admin@laundryflow.co.za / admin123456)`);
    console.log(
      `  • 5 Customer users (customer[1-5]@example.com / customer123456)`,
    );
    console.log(
      `  • 3 Driver users with Driver records (driver[1-3]@laundryflow.co.za / driver123456)`,
    );
    console.log(`  • 10 Orders with various statuses`);
    console.log(`  • 3 Loyalty transactions`);
    console.log(`  • 6 Beauty services (Hair, Makeup, Nails, Facial)`);
    console.log(
      `  • 3 Stylists with profiles (stylist[1-3]@beautyflow.co.za / stylist123456)`,
    );
    console.log(`  • 15 Availability slots (Mon-Fri)`);
    console.log(`  • 5 Sample beauty bookings with appointments`);
    console.log(`  • 3 Beauty review ratings from completed bookings`);
    console.log(
      `  • 5 Service providers (plumber, electrician, carpenter, cleaner, HVAC)`,
    );
    console.log(
      `  • 9 Service categories (Plumbing, Electrical, Carpentry, Cleaning, HVAC, etc)`,
    );
    console.log(`  • 25 Service provider schedules (Mon-Fri, 08:00-17:00)`);
    console.log(`  • 5 Sample service appointments`);
    console.log(`  • 3 Service review ratings from completed appointments`);
    console.log("\n🔐 Test Credentials:");
    console.log("  Admin:    +27100000000 / admin123456");
    console.log("  Customer: +27810000001 / customer123456");
    console.log("  Driver:   +27819000001 / driver123456");
    console.log("  Stylist:  +27825000001 / stylist123456");
    console.log("  Provider: +27825000001 / provider123456");
    console.log("\n✅ Ready for testing!\n");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

seedDatabase();
