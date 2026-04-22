#!/usr/bin/env node
/**
 * ZULA Database Migration - Direct Supabase Connection
 * Uses Supabase connection pooler via pgBouncer
 */

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

// Configuration
const config = {
  host: 'aws-0-eu-west-1.pooler.supabase.com', // Supabase pooler endpoint
  port: 6543,
  database: 'postgres',
  user: 'postgres',
  password: 'Dingb@tDing4783',
  ssl: {
    rejectUnauthorized: true, // SSL required
    ca: null // Let Node use default CA certificates
  }
};

async function runMigration() {
  const client = new Client(config);
  let startTime;

  try {
    console.log('🔄 ZULA Database Migration');
    console.log('==========================\n');
    
    console.log('1️⃣  Connecting to Supabase...');
    startTime = Date.now();
    await client.connect();
    const connectTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`✅ Connected in ${connectTime}s\n`);

    // Test connection
    console.log('2️⃣  Verifying connection...');
    const testResult = await client.query('SELECT 1 as test');
    console.log(`✅ Connection verified\n`);

    // Read migration file
    console.log('3️⃣  Loading migration SQL...');
    const migrationPath = path.join(__dirname, 'backend', 'prisma', 'migrations', '20260314000000_zula_multi_vertical_schema.sql');
    
    if (!fs.existsSync(migrationPath)) {
      throw new Error(`Migration file not found: ${migrationPath}`);
    }

    const sql = fs.readFileSync(migrationPath, 'utf-8');
    const lines = sql.split('\n').filter(l => l.trim() && !l.trim().startsWith('--')).length;
    console.log(`✅ Loaded migration (${sql.length} bytes, ~${lines} statements)\n`);

    // Execute migration
    console.log('4️⃣  Executing migration...');
    console.log('   (This may take 30-60 seconds)\n');
    
    startTime = Date.now();
    await client.query(sql);
    const execTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`✅ Migration completed in ${execTime}s\n`);

    // Verify results
    console.log('5️⃣  Verifying schema...\n');

    // Count tables
    const tables = await client.query(`
      SELECT COUNT(*) as count FROM information_schema.tables 
      WHERE table_schema='public' AND table_type='BASE TABLE'
    `);
    console.log(`   📊 Tables: ${tables.rows[0].count}`);

    // Count enums
    const enums = await client.query(`
      SELECT COUNT(*) as count FROM pg_type WHERE typtype='e'
    `);
    console.log(`   📊 Enums: ${enums.rows[0].count}`);

    // Count indexes
    const indexes = await client.query(`
      SELECT COUNT(*) as count FROM pg_indexes WHERE schemaname='public'
    `);
    console.log(`   📊 Indexes: ${indexes.rows[0].count}`);

    // List tables
    console.log('\n6️⃣  Tables created:\n');
    const tableList = await client.query(`
      SELECT tablename FROM pg_tables 
      WHERE schemaname='public' 
      ORDER BY tablename
    `);
    
    tableList.rows.forEach((row, i) => {
      if ((i + 1) % 3 === 0) {
        console.log(`   ✅ ${row.tablename}`);
      } else {
        process.stdout.write(`   ✅ ${row.tablename.padEnd(30)}`);
      }
    });
    console.log('\n');

    console.log('🎉 MIGRATION SUCCESSFUL!\n');
    console.log('📈 Summary:');
    console.log(`   • ${tables.rows[0].count} tables`);
    console.log(`   • ${enums.rows[0].count} enum types`);
    console.log(`   • ${indexes.rows[0].count} indexes`);
    console.log('\n✅ Your ZULA database is ready for deployment!');

  } catch (error) {
    console.error('\n❌ MIGRATION FAILED\n');
    console.error('Error:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('\n💡 Connection refused. Check credentials and network.');
    } else if (error.code === 'ENOTFOUND') {
      console.error('\n💡 Host not found. Check connection string.');
    } else if (error.message.includes('password')) {
      console.error('\n💡 Authentication failed. Check password in .env.local');
    }
    
    process.exit(1);
  } finally {
    await client.end();
  }
}

// Run
runMigration();
