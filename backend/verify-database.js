#!/usr/bin/env node
/**
 * LaundryFlow Database Verification Script
 * Checks if migration was applied successfully
 */

const { PrismaClient } = require("@prisma/client");

async function verify() {
  const prisma = new PrismaClient();

  console.log("\n🔍 LaundryFlow Database Verification");
  console.log("=============================\n");

  try {
    // Test connection
    console.log("1️⃣  Testing connection...");
    const test = await prisma.$queryRaw`SELECT 1 as test`;
    console.log("   ✅ Connected to database\n");

    // Count tables
    console.log("2️⃣  Checking tables...");
    const tables = await prisma.$queryRaw`
      SELECT COUNT(*) as count FROM information_schema.tables 
      WHERE table_schema='public' AND table_type='BASE TABLE'
    `;
    console.log(`   ✅ Found ${tables[0].count} tables\n`);

    if (Number(tables[0].count) < 8) {
      console.error("   ❌ Not enough tables. Migration may not be complete.");
      process.exit(1);
    }

    // List tables
    console.log("3️⃣  Table listing:");
    const tableList = await prisma.$queryRaw`
      SELECT tablename FROM pg_tables 
      WHERE schemaname='public' 
      ORDER BY tablename
    `;

    tableList.forEach((t) => console.log(`   • ${t.tablename}`));
    console.log();

    // Check enums
    console.log("4️⃣  Checking enum types...");
    const enums = await prisma.$queryRaw`
      SELECT COUNT(*) as count FROM pg_type WHERE typtype='e'
    `;
    console.log(`   ✅ Found ${enums[0].count} enum types\n`);

    // Verify critical enums
    console.log("5️⃣  Verifying critical enums:");
    const verticals = await prisma.$queryRaw`
      SELECT enumlabel FROM pg_enum 
      WHERE enumtypid = 'vertical_type'::regtype
    `;
    console.log(
      `   ✅ vertical_type: ${verticals.map((v) => v.enumlabel).join(", ")}\n`,
    );

    // Check core model access
    console.log("6️⃣  Testing data access...");
    const businesses = await prisma.business.findMany({ take: 1 });
    const users = await prisma.user.findMany({ take: 1 });
    const orders = await prisma.order.findMany({ take: 1 });
    console.log(
      `   ✅ Business table accessible (${businesses.length} sample records)`,
    );
    console.log(`   ✅ User table accessible (${users.length} sample records)`);
    console.log(
      `   ✅ Order table accessible (${orders.length} sample records)\n`,
    );

    console.log("✅ ALL CHECKS PASSED!\n");
    console.log("🚀 Database is ready for development\n");
  } catch (error) {
    console.error("\n❌ VERIFICATION FAILED");
    console.error("Error:", error.message);
    console.error(
      "\n💡 Tip: Make sure migration was applied via Supabase web UI",
    );
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

verify();
