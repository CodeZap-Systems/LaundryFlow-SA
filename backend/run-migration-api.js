#!/usr/bin/env node
/**
 * ZULA Migration via Supabase REST API
 */

const fs = require("fs");
const path = require("path");
const https = require("https");

const projectId = process.env.SUPABASE_PROJECT_ID || "";
const secretKey = process.env.SUPABASE_SECRET_KEY || "";

async function executeSQL(sql) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: `${projectId}.supabase.co`,
      port: 443,
      path: "/rest/v1/rpc/exec_sql",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secretKey}`,
        Prefer: "return=minimal",
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(data);
        } else {
          reject(new Error(`${res.statusCode}: ${data}`));
        }
      });
    });

    req.on("error", reject);
    req.write(JSON.stringify({ sql }));
    req.end();
  });
}

async function runMigration() {
  console.log("🔄 ZULA Database Migration via REST API");
  console.log("========================================\n");

  try {
    if (!projectId || !secretKey) {
      throw new Error(
        "SUPABASE_PROJECT_ID and SUPABASE_SECRET_KEY must be set in environment",
      );
    }

    const migrationPath = path.join(
      __dirname,
      "prisma",
      "migrations",
      "20260314000000_zula_multi_vertical_schema.sql",
    );
    const sql = fs.readFileSync(migrationPath, "utf-8");

    console.log("📊 Migration SQL:");
    console.log(`   ${sql.length} bytes`);
    console.log(`   ${sql.split(";").length} statements\n`);

    console.log("🚀 Executing...");
    const result = await executeSQL(sql);
    console.log("✅ Migration complete!");
    console.log(`Response: ${result}\n`);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

runMigration();
