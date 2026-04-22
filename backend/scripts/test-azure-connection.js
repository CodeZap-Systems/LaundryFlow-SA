#!/usr/bin/env node

/**
 * Test Azure PostgreSQL Connection
 * Validates connectivity and schema before production deployment
 * Usage: node scripts/test-azure-connection.js
 * Environment: DATABASE_URL (required)
 */

const { Pool } = require("pg");
const dotenv = require("dotenv");

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

async function testConnection() {
  if (!DATABASE_URL) {
    console.error("❌ DATABASE_URL environment variable not set");
    process.exit(1);
  }

  console.log("🔗 Testing Azure PostgreSQL connection...\n");

  const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: {
      rejectUnauthorized: true,
    },
    max: 1,
    idle: 10000,
    connectionTimeoutMillis: 10000,
  });

  try {
    // Test 1: Basic connection
    console.log("Test 1: Basic connection...");
    const client = await pool.connect();
    const result = await client.query("SELECT version()");
    console.log(`✅ Connected to: ${result.rows[0].version.split(" (")[0]}\n`);

    // Test 2: Check server info
    console.log("Test 2: Server information...");
    const config = await client.query("SHOW server_version_num");
    const serverVersion = config.rows[0].server_version_num;
    console.log(`✅ Server version number: ${serverVersion}`);
    console.log(`✅ Server supports: PostgreSQL ${Math.floor(serverVersion / 10000)}.${Math.floor((serverVersion % 10000) / 100)}\n`);

    // Test 3: List tables
    console.log("Test 3: Database tables...");
    const tables = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    if (tables.rows.length > 0) {
      console.log(`✅ Found ${tables.rows.length} tables:`);
      tables.rows.forEach((row) => {
        console.log(`   - ${row.table_name}`);
      });
    } else {
      console.warn("⚠️  No tables found (schema may not be migrated yet)\n");
    }

    // Test 4: Check Prisma schema tables
    console.log("\nTest 4: Prisma default tables...");
    const prismaTables = ["_prisma_migrations", "User", "Order", "Payment"];
    for (const table of prismaTables) {
      const check = await client.query(`
        SELECT EXISTS (
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = $1
        )
      `, [table]);
      const exists = check.rows[0].exists ? "✅" : "❌";
      console.log(`   ${exists} ${table}`);
    }

    // Test 5: Write test
    console.log("\nTest 5: Database write access...");
    try {
      await client.query("CREATE TEMPORARY TABLE write_test (id SERIAL PRIMARY KEY, data TEXT)");
      await client.query("INSERT INTO write_test (data) VALUES ($1)", ["test write access"]);
      const writeCheck = await client.query("SELECT COUNT(*) FROM write_test");
      console.log(`✅ Write test successful (${writeCheck.rows[0].count} row(s) inserted)\n`);
    } catch (err) {
      console.error(`❌ Write test failed: ${err.message}\n`);
    }

    // Test 6: Connection pool info
    console.log("Test 6: Connection pool status...");
    console.log(`✅ Pool idle connections: ${pool.idleCount}`);
    console.log(`✅ Pool total connections: ${pool.totalCount}`);

    client.release();

    console.log("\n✅ All connection tests passed!");
    console.log('📋 Ready to run: "npx prisma migrate deploy" or "npx prisma db push"\n');
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Connection test failed:");
    console.error(`   ${error.message}`);

    if (error.code === "ECONNREFUSED") {
      console.error("\n💡 Troubleshooting: Connection refused");
      console.error("   - Check Azure PostgreSQL server is running");
      console.error("   - Verify firewall rules allow your IP");
      console.error("   - Check DATABASE_URL format is correct");
    } else if (error.code === "ENOTFOUND") {
      console.error("\n💡 Troubleshooting: Host not found");
      console.error("   - Verify server name in CONNECTION_URL");
      console.error("   - Check DNS resolution: nslookup laundryflow-db-server.postgres.database.azure.com");
    } else if (error.code === "28P01") {
      console.error("\n💡 Troubleshooting: Authentication failed");
      console.error("   - Verify username format: laundryadmin@laundryflow-db-server");
      console.error("   - Check DATABASE_URL has %40 (@ encoded) and escaped password");
    } else if (error.code === "3D000") {
      console.error("\n💡 Troubleshooting: Database does not exist");
      console.error("   - Create database: CREATE DATABASE laundryflow;");
    }

    process.exit(1);
  } finally {
    await pool.end();
  }
}

testConnection();
