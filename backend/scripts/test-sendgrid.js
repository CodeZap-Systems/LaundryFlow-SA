#!/usr/bin/env node
/**
 * SendGrid Email Delivery Test
 * Tests real email delivery through SendGrid
 */

const path = require("path");
const dotenv = require("dotenv");
const axios = require("axios");

dotenv.config({ path: path.join(__dirname, "..", ".env.local") });

const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const FROM_EMAIL = process.env.FROM_EMAIL || "noreply@sigadoc.co.za";
const FROM_NAME = process.env.FROM_NAME || "SigaDoc by CodeZap";

async function sendTestEmail() {
  console.log("\n🦁 SendGrid Email Delivery Test\n");
  console.log("=========================================");

  if (
    !SENDGRID_API_KEY ||
    SENDGRID_API_KEY === "placeholder" ||
    !SENDGRID_API_KEY.startsWith("SG.")
  ) {
    console.error("❌ Error: SENDGRID_API_KEY not configured in .env.local");
    console.error("\nPlease follow these steps:");
    console.error(
      "1. Get your SendGrid API key from https://app.sendgrid.com/settings/api_keys",
    );
    console.error('2. Add to .env.local: SENDGRID_API_KEY="SG.xxxxxxxx..."');
    console.error("3. Run this script again\n");
    process.exit(1);
  }

  try {
    console.log("\n[1/3] Preparing test email...");
    const testEmail = `sigadoc-test-${Date.now()}@test.local`;
    const otpCode = Math.floor(100000 + Math.random() * 900000);

    console.log(`  To: ${testEmail}`);
    console.log(`  OTP: ${otpCode}`);
    console.log(`  From: ${FROM_EMAIL} (${FROM_NAME})`);

    console.log("\n[2/3] Sending via SendGrid API...");

    const response = await axios.post(
      "https://api.sendgrid.com/v3/mail/send",
      {
        personalizations: [
          {
            to: [
              {
                email: testEmail,
                name: "SigaDoc Test",
              },
            ],
          },
        ],
        from: {
          email: FROM_EMAIL,
          name: FROM_NAME,
        },
        subject: "SigaDoc OTP Test",
        html: `
          <h2>🦁 SigaDoc by CodeZap</h2>
          <p>This is a test email from SigaDoc production environment.</p>
          <p><strong>Your verification code is: ${otpCode}</strong></p>
          <p>This code expires in 15 minutes.</p>
          <hr />
          <p style="font-size: 12px; color: #666;">
            If you didn't expect this email, please ignore it.
          </p>
        `,
      },
      {
        headers: {
          Authorization: `Bearer ${SENDGRID_API_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log(
      `✅ Email queued for delivery (ID: ${response.headers["x-message-id"]})`,
    );

    console.log("\n[3/3] SendGrid Response");
    console.log(`  Status: ${response.status}`);
    console.log(`  Message ID: ${response.headers["x-message-id"]}`);

    console.log("\n=========================================");
    console.log("✅ SUCCESS! SendGrid is configured correctly.\n");
    console.log("📧 Check your email for the test message.");
    console.log("⏱️  Allow 1-5 minutes for delivery.\n");

    console.log("Next steps:");
    console.log("1. Verify you received the email");
    console.log("2. Run complete test: npm run sigadoc:e2e");
    console.log("3. Check server logs for email delivery confirmation\n");
  } catch (error) {
    if (error.response) {
      console.error(`❌ SendGrid Error (${error.response.status}):`);
      console.error(JSON.stringify(error.response.data, null, 2));

      if (error.response.status === 401) {
        console.error(
          "\n🔑 Authentication failed. Check your SENDGRID_API_KEY is correct.",
        );
      } else if (error.response.status === 403) {
        console.error(
          "\n🔒 Permission denied. Ensure API key has 'Mail Send' permission.",
        );
      }
    } else {
      console.error("❌ Error:", error.message);
    }
    process.exit(1);
  }
}

sendTestEmail();
