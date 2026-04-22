#!/usr/bin/env node
/**
 * ZULA Database Migration Runner
 * Applies the multi-vertical schema to Supabase PostgreSQL
 */

const fs = require("fs");
const path = require("path");

// Check if pg module is installed
let pkg;
try {
  pkg = require("pg");
} catch (e) {
  console.error("❌ PostgreSQL client not found. Installing...");
  const { execSync } = require("child_process");
  try {
    execSync("npm install pg --save-dev", { stdio: "inherit" });
    pkg = require("pg");
  } catch (installError) {
    console.error("❌ Failed to install pg module:", installError.message);
    process.exit(1);
  }
}

const { Client } = pkg;

async function runMigration() {
  console.log("🔄 ZULA Database Migration Runner");
  console.log("===================================\n");

  const connectionString = process.env.DATABASE_URL || "";

  if (!connectionString) {
    throw new Error("DATABASE_URL must be set before running migrations");
  }

  const safeHost = connectionString.includes("@")
    ? connectionString.split("@")[1]
    : "(custom-connection-string)";
  console.log("📍 Connecting to:", safeHost);

  const client = new Client({
    connectionString: connectionString,
    ssl: { rejectUnauthorized: false }, // Required for Supabase
  });

  try {
    // 1. Connect to database
    console.log("\n1️⃣ Connecting to database...");
    await client.connect();
    console.log("✅ Connected!");

    // 2. Read migration file
    console.log("\n2️⃣ Loading migration file...");
    const migrationPath = path.join(
      __dirname,
      "prisma",
      "migrations",
      "20260314000000_zula_multi_vertical_schema.sql",
    );

    if (!fs.existsSync(migrationPath)) {
      throw new Error(`Migration file not found: ${migrationPath}`);
    }

    const migrationSQL = fs.readFileSync(migrationPath, "utf-8");
    console.log(`✅ Loaded ${migrationPath.split("/").pop()}`);

    // 3. Count SQL statements
    const stmts = migrationSQL
      .split(";\n")
      .filter((stmt) => stmt.trim() && !stmt.trim().startsWith("--")).length;
    console.log(`📊 Found ${stmts} SQL statements\n`);

    // 4. Execute migration
    console.log("3️⃣ Executing migration...");
    console.log("   (This may take 30-60 seconds)\n");

    const startTime = Date.now();
    await client.query(migrationSQL);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(`✅ Migration completed in ${duration}s`);

    // 5. Verify results
    console.log("\n4️⃣ Verifying schema...");

    // Count tables
    const tableResult = await client.query(`
      SELECT COUNT(*) as table_count 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
    `);
    const tableCount = tableResult.rows[0].table_count;
    console.log(`   ✅ Tables created: ${tableCount}`);

    // Count enums
    const enumResult = await client.query(`
      SELECT COUNT(*) as enum_count 
      FROM pg_type 
      WHERE typtype='e'
    `);
    const enumCount = enumResult.rows[0].enum_count;
    console.log(`   ✅ Enums created: ${enumCount}`);

    // Count indexes
    const indexResult = await client.query(`
      SELECT COUNT(*) as index_count 
      FROM pg_indexes 
      WHERE schemaname='public'
    `);
    const indexCount = indexResult.rows[0].index_count;
    console.log(`   ✅ Indexes created: ${indexCount}`);

    // Count RLS policies
    const rlsResult = await client.query(`
      SELECT COUNT(*) as rls_count 
      FROM pg_policies
    `);
    const rlsCount = rlsResult.rows[0].rls_count;
    console.log(`   ✅ RLS policies created: ${rlsCount}`);

    console.log("\n✅ MIGRATION SUCCESSFUL!");
    console.log("\n📊 Summary:");
    console.log(`   • ${tableCount} tables`);
    console.log(`   • ${enumCount} enum types`);
    console.log(`   • ${indexCount} indexes`);
    console.log(`   • ${rlsCount} RLS policies`);
    console.log("\n🚀 Your ZULA database is ready!");
  } catch (error) {
    console.error("\n❌ MIGRATION FAILED");
    console.error("Error:", error.message);

    if (error.code === "ECONNREFUSED") {
      console.error("\n💡 Tip: Check your database credentials in .env.local");
    } else if (error.code === "ENOTFOUND") {
      console.error("\n💡 Tip: Check that your database host is correct");
    }

    process.exit(1);
  } finally {
    // 6. Close connection
    await client.end();
  }
}

// Run migration
runMigration().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
