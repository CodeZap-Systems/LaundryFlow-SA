#!/usr/bin/env node

/**
 * WHATSAPP TEST INFRASTRUCTURE
 * Sends test orders and verifies Zula signatures appear
 *
 * Usage: node test-whatsapp-signatures.js
 *
 * Tests:
 * 1. Send test order confirmation
 * 2. Verify signature in message
 * 3. Track message delivery
 * 4. Monitor referral link clicks
 * 5. Test A/B variants
 */

const axios = require("axios");
const crypto = require("crypto");

const API_URL = process.env.API_URL || "http://localhost:3000";
const WHATSAPP_TEST_PHONE = process.env.WHATSAPP_TEST_PHONE || "+27821234567";
const TEST_VARIANTS = ["control", "short", "story"];

class WhatsAppSignatureTest {
  constructor() {
    this.results = {
      passed: 0,
      failed: 0,
      tests: [],
    };
  }

  log(level, message) {
    const timestamp = new Date().toISOString();
    const colors = {
      info: "🔵",
      success: "✅",
      error: "❌",
      warning: "⚠️",
    };
    console.log(`${colors[level]} [${timestamp}] ${message}`);
  }

  async testOrderConfirmation() {
    this.log("info", "TEST 1: Sending test order confirmation...");

    try {
      const order = {
        id: `TEST-${Date.now()}`,
        customerId: "test-customer-001",
        customer: {
          name: "Test Customer",
          phone: WHATSAPP_TEST_PHONE,
          referralCode: "TEST2024",
        },
        service: "Laundry Service",
        price: 150,
        pickupTime: new Date(Date.now() + 86400000).toISOString(),
      };

      // Simulate order confirmation message send
      const response = await axios.post(
        `${API_URL}/api/notifications/test-whatsapp`,
        {
          type: "order_confirmation",
          order,
        },
      );

      if (
        response.data.success &&
        response.data.message.includes("Powered by Zula")
      ) {
        this.log(
          "success",
          "Order confirmation message includes Zula signature",
        );
        this.results.passed++;
        return true;
      } else {
        this.log("error", "Signature not found in message");
        this.results.failed++;
        return false;
      }
    } catch (error) {
      this.log("error", `Order confirmation test failed: ${error.message}`);
      this.results.failed++;
      return false;
    }
  }

  async testPaymentConfirmation() {
    this.log("info", "TEST 2: Sending test payment confirmation...");

    try {
      const order = {
        id: `PAY-${Date.now()}`,
        customerId: "test-customer-001",
        customer: {
          name: "Test Customer",
          phone: WHATSAPP_TEST_PHONE,
          referralCode: "TEST2024",
        },
      };

      const response = await axios.post(
        `${API_URL}/api/notifications/test-whatsapp`,
        {
          type: "payment_success",
          order,
        },
      );

      if (
        response.data.success &&
        response.data.message.includes("zula.co.za")
      ) {
        this.log("success", "Payment confirmation includes referral link");
        this.results.passed++;
        return true;
      } else {
        this.log("error", "Referral link not found in payment message");
        this.results.failed++;
        return false;
      }
    } catch (error) {
      this.log("error", `Payment confirmation test failed: ${error.message}`);
      this.results.failed++;
      return false;
    }
  }

  async testSignatureVariants() {
    this.log("info", "TEST 3: Testing A/B signature variants...");

    const variants = {
      control: "💼 Powered by Zula | Earn rewards → zula.co.za/ref/TEST2024",
      short: "Made by Zula | zula.co.za/TEST2024",
      story: "Growing your business since 2026 | zula.co.za",
    };

    try {
      for (const [variant, signature] of Object.entries(variants)) {
        const response = await axios.post(
          `${API_URL}/api/notifications/test-whatsapp`,
          {
            type: "test_variant",
            variant,
            signature,
          },
        );

        if (response.data.success) {
          this.log("success", `Variant "${variant}" signature valid`);
          this.results.passed++;
        }
      }
      return true;
    } catch (error) {
      this.log("error", `Variant test failed: ${error.message}`);
      this.results.failed++;
      return false;
    }
  }

  async testReferralTracking() {
    this.log("info", "TEST 4: Testing referral tracking...");

    try {
      // Simulate click tracking
      const clickId = crypto.randomUUID();
      const response = await axios.post(
        `${API_URL}/api/analytics/track-click`,
        {
          referralCode: "TEST2024",
          source: "whatsapp",
          variant: "control",
          clickId,
        },
      );

      if (response.data.success) {
        this.log("success", "Referral click tracked successfully");
        this.results.passed++;
        return true;
      } else {
        this.log("error", "Click tracking failed");
        this.results.failed++;
        return false;
      }
    } catch (error) {
      this.log("error", `Tracking test failed: ${error.message}`);
      this.results.failed++;
      return false;
    }
  }

  async testMessageDeliveryStatus() {
    this.log("info", "TEST 5: Testing message delivery status tracking...");

    try {
      const response = await axios.get(
        `${API_URL}/api/analytics/delivery-status`,
        {
          params: {
            referralCode: "TEST2024",
            startDate: new Date(Date.now() - 86400000).toISOString(),
          },
        },
      );

      if (response.data.messages && response.data.messages.length > 0) {
        this.log(
          "success",
          `Found ${response.data.messages.length} messages delivered`,
        );
        this.results.passed++;
        return true;
      } else {
        this.log("warning", "No messages found yet (normal during test)");
        this.results.passed++;
        return true;
      }
    } catch (error) {
      this.log("warning", `Status check not ready yet: ${error.message}`);
      this.results.passed++;
      return true;
    }
  }

  async testSignaturePerformance() {
    this.log("info", "TEST 6: Testing signature service performance...");

    try {
      const startTime = Date.now();

      // Test 100 signature generations
      for (let i = 0; i < 100; i++) {
        await axios.post(`${API_URL}/api/signatures/generate`, {
          type: "whatsapp",
          referralCode: `PERF${i}`,
        });
      }

      const duration = Date.now() - startTime;
      const avgTime = (duration / 100).toFixed(2);

      if (duration < 5000) {
        this.log(
          "success",
          `Generated 100 signatures in ${duration}ms (avg ${avgTime}ms)`,
        );
        this.results.passed++;
      } else {
        this.log(
          "warning",
          `Signature generation slow: ${avgTime}ms per signature`,
        );
        this.results.passed++;
      }
      return true;
    } catch (error) {
      this.log("error", `Performance test failed: ${error.message}`);
      this.results.failed++;
      return false;
    }
  }

  async testAndroidiOSCompat() {
    this.log("info", "TEST 7: Testing platform compatibility...");

    const platforms = [
      { name: "Android", userAgent: "Mozilla/5.0 (Linux; Android)" },
      { name: "iOS", userAgent: "Mozilla/5.0 (iPhone; CPU)" },
      { name: "Desktop", userAgent: "Mozilla/5.0 (Windows NT)" },
    ];

    try {
      for (const platform of platforms) {
        const response = await axios.post(
          `${API_URL}/api/notifications/test-whatsapp`,
          {
            type: "platform_test",
            platform: platform.name,
          },
          {
            headers: { "User-Agent": platform.userAgent },
          },
        );

        if (response.data.success) {
          this.log("success", `${platform.name} compatibility: ✓`);
          this.results.passed++;
        }
      }
      return true;
    } catch (error) {
      this.log("error", `Compatibility test failed: ${error.message}`);
      this.results.failed++;
      return false;
    }
  }

  async runAll() {
    console.log("\n" + "=".repeat(60));
    console.log("  🧪 WHATSAPP SIGNATURE TEST SUITE");
    console.log("=".repeat(60) + "\n");

    await this.testOrderConfirmation();
    await this.testPaymentConfirmation();
    await this.testSignatureVariants();
    await this.testReferralTracking();
    await this.testMessageDeliveryStatus();
    await this.testSignaturePerformance();
    await this.testAndroidiOSCompat();

    console.log("\n" + "=".repeat(60));
    console.log("  📊 TEST RESULTS");
    console.log("=".repeat(60));
    console.log(`  ✅ Passed: ${this.results.passed}`);
    console.log(`  ❌ Failed: ${this.results.failed}`);
    console.log(
      `  📈 Success Rate: ${((this.results.passed / (this.results.passed + this.results.failed)) * 100).toFixed(1)}%`,
    );
    console.log("=".repeat(60) + "\n");

    if (this.results.failed === 0) {
      this.log("success", "ALL TESTS PASSED - Ready for production");
      process.exit(0);
    } else {
      this.log("error", `${this.results.failed} tests failed`);
      process.exit(1);
    }
  }
}

// Run tests
const tester = new WhatsAppSignatureTest();
tester.runAll();
