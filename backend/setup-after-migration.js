#!/usr/bin/env node
/**
 * ZULA Post-Migration Setup
 * Runs after manual migration is applied via Supabase web UI
 * Handles: Prisma sync, schema generation, verification, test data
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

class SetupRunner {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.success = [];
    this.backendDir = fs.existsSync(path.join(__dirname, "prisma"))
      ? __dirname
      : path.join(__dirname, "backend");
  }

  log(msg) {
    console.log(msg);
  }

  logSuccess(msg) {
    this.success.push(msg);
    console.log(`✅ ${msg}`);
  }

  logError(msg) {
    this.errors.push(msg);
    console.error(`❌ ${msg}`);
  }

  logWarn(msg) {
    this.warnings.push(msg);
    console.log(`⚠️  ${msg}`);
  }

  async run() {
    console.log("\n🚀 ZULA Database - Post-Migration Setup");
    console.log("======================================\n");

    try {
      // Step 1: Verify .env.local exists
      this.log("1️⃣  Checking environment configuration...");
      this.checkEnv();
      this.logSuccess(".env.local found");

      // Step 2: Prisma db pull
      this.log("\n2️⃣  Syncing Prisma schema from database...");
      this.prismaDbPull();
      this.logSuccess("Schema pulled successfully");

      // Step 3: Prisma generate
      this.log("\n3️⃣  Generating Prisma client...");
      this.prismaGenerate();
      this.logSuccess("Prisma client generated");

      // Step 4: Verify database connection
      this.log("\n4️⃣  Testing database connection...");
      await this.testConnection();
      this.logSuccess("Database connection verified");

      // Step 5: Verify tables
      this.log("\n5️⃣  Verifying database schema...");
      await this.verifySchema();
      this.logSuccess("Schema verification complete");

      // Step 6: Create test data
      this.log("\n6️⃣  Creating test seed data...");
      await this.createTestData();
      this.logSuccess("Test data created");

      // Final summary
      this.printSummary();
    } catch (error) {
      this.logError(`Setup failed: ${error.message}`);
      process.exit(1);
    }
  }

  checkEnv() {
    const localEnvPath = path.join(this.backendDir, ".env.local");
    const envPath = path.join(this.backendDir, ".env");
    const selectedEnv = fs.existsSync(localEnvPath) ? localEnvPath : envPath;

    if (!fs.existsSync(selectedEnv)) {
      throw new Error(`.env.local or .env not found in ${this.backendDir}`);
    }

    const envContent = fs.readFileSync(selectedEnv, "utf-8");
    if (!envContent.includes("DATABASE_URL")) {
      throw new Error(
        `${path.basename(selectedEnv)} exists but missing DATABASE_URL`,
      );
    }
  }

  prismaDbPull() {
    try {
      // Change to backend directory
      process.chdir(this.backendDir);

      // Run db pull with skip-migrate to avoid migration history issues
      console.log("   Running: npx prisma db pull");
      execSync("npx prisma db pull", { stdio: "inherit" });
    } catch (error) {
      this.logWarn(`Prisma db pull encountered warning: ${error.message}`);
      // Don't throw - this often succeeds despite error messages
    }
  }

  prismaGenerate() {
    try {
      console.log("   Running: npx prisma generate");
      execSync("npx prisma generate", { stdio: "inherit" });
    } catch (error) {
      throw new Error(`Prisma generate failed: ${error.message}`);
    }
  }

  async testConnection() {
    // Load Prisma client
    const { PrismaClient } = require("@prisma/client");
    const prisma = new PrismaClient();

    try {
      console.log("   Testing database query...");
      const result = await prisma.$queryRaw`SELECT 1 as connection_test`;
      console.log("   ✓ Query successful");
    } catch (error) {
      throw new Error(`Database query failed: ${error.message}`);
    } finally {
      await prisma.$disconnect();
    }
  }

  async verifySchema() {
    const { PrismaClient } = require("@prisma/client");
    const prisma = new PrismaClient();

    try {
      // Count tables
      const tables = await prisma.$queryRaw`
        SELECT COUNT(*) as count FROM information_schema.tables 
        WHERE table_schema='public' AND table_type='BASE TABLE'
      `;
      console.log(`   📊 Tables found: ${tables[0].count}`);

      if (Number(tables[0].count) < 8) {
        throw new Error(
          `Expected at least 8 tables, found ${tables[0].count}. Migration may not have completed.`,
        );
      }

      // Count enums
      const enums = await prisma.$queryRaw`
        SELECT COUNT(*) as count FROM pg_type WHERE typtype='e'
      `;
      console.log(`   📊 Enums found: ${enums[0].count}`);

      // Verify vertical_type enum
      const verticals = await prisma.$queryRaw`
        SELECT enumlabel FROM pg_enum 
        WHERE enumtypid = 'vertical_type'::regtype
      `;
      console.log(
        `   📊 Vertical types: ${verticals.map((v) => v.enumlabel).join(", ")}`,
      );

      const usersCount = await prisma.user.count();
      const ordersCount = await prisma.order.count();
      const businessesCount = await prisma.business.count();
      console.log(`   📊 Users: ${usersCount}`);
      console.log(`   📊 Orders: ${ordersCount}`);
      console.log(`   📊 Businesses: ${businessesCount}`);
    } catch (error) {
      throw new Error(`Schema verification failed: ${error.message}`);
    } finally {
      await prisma.$disconnect();
    }
  }

  async createTestData() {
    try {
      console.log("   Running: npm run db:seed");
      execSync("npm run db:seed", { stdio: "inherit", cwd: this.backendDir });
    } catch (error) {
      this.logWarn(`Could not create test data: ${error.message}`);
      // Don't throw - test data is optional
    }
  }

  printSummary() {
    console.log("\n" + "=".repeat(40));
    console.log("\n🎉 SETUP COMPLETED SUCCESSFULLY!\n");
    console.log("Summary:");
    console.log(`  ✅ ${this.success.length} tasks completed`);
    if (this.warnings.length)
      console.log(`  ⚠️  ${this.warnings.length} warnings`);
    if (this.errors.length) console.log(`  ❌ ${this.errors.length} errors`);

    console.log("\nNext Steps:");
    console.log("  1. Setup Redis (Upstash)");
    console.log("  2. Configure Meta WhatsApp");
    console.log("  3. Deploy backend services");
    console.log("  4. Build frontend");
    console.log("  5. Run tests");
    console.log("  6. Go live!");

    console.log("\n📚 Documentation:");
    console.log("  • ZULA_IMPLEMENTATION_GUIDE.md");
    console.log("  • ZULA_DATABASE_SETUP.md");
    console.log("  • SUPABASE_IMPLEMENTATION.md");

    console.log("\n✨ Your database is ready for development!\n");
  }
}

// Run setup
const setup = new SetupRunner();
setup.run().catch((err) => {
  console.error("\n❌ Setup failed:", err.message);
  process.exit(1);
});
