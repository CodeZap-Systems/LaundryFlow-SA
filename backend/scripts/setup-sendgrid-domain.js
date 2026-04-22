#!/usr/bin/env node
/**
 * SendGrid Domain Verification Setup Guide
 * Validates DNS propagation and SendGrid domain authentication
 */

const dns = require("dns").promises;
const axios = require("axios");
const path = require("path");
const fs = require("fs");

async function checkDNSRecords() {
  console.log("\n🔍 Checking DNS Record Propagation...\n");

  const records = [
    {
      name: "em5304.codezap.co.za",
      expectedValue: "u97600341.wl092.sendgrid.net",
      type: "CNAME",
    },
    {
      name: "s1._domainkey.codezap.co.za",
      expectedValue: "s1.domainkey.u97600341.wl092.sendgrid.net",
      type: "CNAME",
    },
    {
      name: "s2._domainkey.codezap.co.za",
      expectedValue: "s2.domainkey.u97600341.wl092.sendgrid.net",
      type: "CNAME",
    },
  ];

  for (const record of records) {
    try {
      const result = await dns.resolveCname(record.name);
      const resolved = result[0];
      const status =
        resolved === record.expectedValue + "."
          ? "✅ PROPAGATED"
          : "⚠️ MISMATCH";
      console.log(`${status} | ${record.name}`);
      console.log(`  Expected: ${record.expectedValue}`);
      console.log(`  Resolved: ${resolved}\n`);
    } catch (error) {
      console.log(`❌ NOT FOUND | ${record.name}`);
      console.log(`  Error: ${error.message}\n`);
    }
  }
}

async function generateSetupGuide() {
  console.log("\n📋 SendGrid Domain Verification Setup Guide\n");
  console.log("=========================================\n");

  console.log("STEP 1: Verify DNS Records in Afrihost");
  console.log("─────────────────────────────────────");
  console.log("✅ From your screenshot, these records are already added:");
  console.log("   • em5304.codezap.co.za → u97600341.wl092.sendgrid.net");
  console.log(
    "   • s1._domainkey.codezap.co.za → s1.domainkey.u97600341.wl092.sendgrid.net",
  );
  console.log(
    "   • s2._domainkey.codezap.co.za → s2.domainkey.u97600341.wl092.sendgrid.net",
  );
  console.log(
    "\n💡 Tip: DNS propagation takes 5-30 minutes. Check status above.\n",
  );

  console.log("STEP 2: Verify Domain in SendGrid Console");
  console.log("──────────────────────────────────────");
  console.log("1. Log in to SendGrid (https://app.sendgrid.com)");
  console.log("2. Go to Settings → Sender Authentication");
  console.log("3. Click 'Verify Your Domain' or find codezap.co.za");
  console.log("4. Check for green ✅ checkmarks on all three CNAME records");
  console.log("   - em5304");
  console.log("   - s1._domainkey");
  console.log("   - s2._domainkey");
  console.log(
    "\n⏳ Domain verification usually completes when DNS propagates.\n",
  );

  console.log("STEP 3: Create SendGrid API Key");
  console.log("───────────────────────────────");
  console.log("1. In SendGrid console (https://app.sendgrid.com)");
  console.log("2. Go to Settings → API Keys");
  console.log("3. Click 'Create API Key'");
  console.log("4. Name: 'sigadoc-production'");
  console.log("5. Permissions: Full Access (for now) or:");
  console.log("   - Mail Send (required)");
  console.log("   - Template Manager (optional)");
  console.log("   - Email Activity (optional)");
  console.log("6. Click 'Create & View'");
  console.log("7. Copy the API key (you won't see it again!)\n");

  console.log("STEP 4: Update Environment Configuration");
  console.log("────────────────────────────────────────");
  console.log("Add these to your .env.local file:");
  console.log(
    '   SENDGRID_API_KEY="SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"',
  );
  console.log('   FROM_EMAIL="noreply@sigadoc.co.za"');
  console.log('   FROM_NAME="SigaDoc by CodeZap"');
  console.log("");
  console.log("Replace SG.xxx with your actual API key from SendGrid.\n");

  console.log("STEP 5: Verify From Email in SendGrid");
  console.log("──────────────────────────────────────");
  console.log("1. In SendGrid console, go to Settings → Sender Authentication");
  console.log(
    "2. Under Sender Identities, verify or add: noreply@sigadoc.co.za",
  );
  console.log("3. If domain is verified, email is automatically verified ✅\n");

  console.log("STEP 6: Test Email Delivery");
  console.log("──────────────────────────");
  console.log("Run this command to send a test email through SendGrid:\n");
  console.log(
    "   cd c:\\Users\\HOME\\LaundryFlow-SA\\backend && node scripts/test-sendgrid.js\n",
  );
}

async function main() {
  try {
    console.log("🦁 SigaDoc — SendGrid Domain Verification Setup\n");
    await checkDNSRecords();
    await generateSetupGuide();

    console.log("Status Summary:");
    console.log("──────────────");
    console.log(
      "✅ DNS Records: Already configured in Afrihost (verify propagation above)",
    );
    console.log("⏳ SendGrid Domain: Pending verification");
    console.log("⏳ API Key: Pending creation in SendGrid");
    console.log("⏳ Environment Config: Pending .env.local update\n");

    console.log(
      "Next action: Complete STEP 1-3, then update .env.local and run test.\n",
    );
  } catch (error) {
    console.error("Error:", error.message);
  }
}

main();
