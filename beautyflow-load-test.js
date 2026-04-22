#!/usr/bin/env node
/**
 * BeautyFlow Load Test Suite
 * Tests concurrent appointment bookings, payments, and system stability
 *
 * Usage: node beautyflow-load-test.js [--scenario=all|bookings|payments|sustained]
 *
 * This script simulates production load and validates system performance
 */

const http = require("http");
const https = require("https");

const config = {
  baseUrl: process.env.BASE_URL || "http://localhost:3001",
  testDuration: 60000, // 1 minute for quick test
  concurrentUsers: 50,
  bookingsPerUser: 5,
  scenario: process.argv.includes("--scenario")
    ? process.argv.find((arg) => arg.startsWith("--scenario=")).split("=")[1]
    : "all",
};

// Test data
const testServices = [
  { id: "1", name: "Haircut", price: 350, duration: 30 },
  { id: "2", name: "Color", price: 750, duration: 90 },
  { id: "3", name: "Massage", price: 500, duration: 60 },
];

const testProviders = [
  { id: "1", name: "Sarah", specialization: "Hair" },
  { id: "2", name: "Maria", specialization: "Spa" },
  { id: "3", name: "Emma", specialization: "Nails" },
];

// Metrics collection
const metrics = {
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  responseTimes: [],
  errors: [],
  startTime: Date.now(),
};

/**
 * Make HTTP request to API
 */
function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(config.baseUrl + path);
    const isHttps = url.protocol === "https:";
    const lib = isHttps ? https : http;

    const startTime = Date.now();
    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname + url.search,
      method: method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer test-token-${Math.random()}`,
      },
    };

    const req = lib.request(options, (res) => {
      let responseBody = "";

      res.on("data", (chunk) => (responseBody += chunk));
      res.on("end", () => {
        const responseTime = Date.now() - startTime;
        metrics.responseTimes.push(responseTime);
        metrics.totalRequests++;

        if (res.statusCode >= 200 && res.statusCode < 300) {
          metrics.successfulRequests++;
          resolve({ statusCode: res.statusCode, body: responseBody });
        } else {
          metrics.failedRequests++;
          reject({ statusCode: res.statusCode, body: responseBody });
        }
      });
    });

    req.on("error", (error) => {
      metrics.failedRequests++;
      metrics.totalRequests++;
      metrics.errors.push(error.message);
      reject(error);
    });

    req.on("timeout", () => {
      metrics.failedRequests++;
      metrics.totalRequests++;
      metrics.errors.push("Request timeout");
      req.destroy();
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

/**
 * Simulate user booking appointment
 */
async function simulateBooking(userId) {
  const service = testServices[Math.floor(Math.random() * testServices.length)];
  const provider =
    testProviders[Math.floor(Math.random() * testProviders.length)];

  try {
    const appointmentData = {
      customerId: `customer-${userId}`,
      providerId: provider.id,
      serviceId: service.id,
      appointmentDate: new Date(Date.now() + 86400000).toISOString(),
      startTime: "10:00",
      duration: service.duration,
      notes: `Load test booking ${userId}`,
    };

    await makeRequest("POST", "/api/beautyflow/appointments", appointmentData);
  } catch (error) {
    // Errors are tracked in metrics
  }
}

/**
 * Simulate user browsing providers
 */
async function simulateBrowsing(userId) {
  try {
    await makeRequest("GET", "/api/beautyflow/providers");
    await makeRequest(
      "GET",
      `/api/beautyflow/providers/${Math.floor(Math.random() * 3) + 1}`,
    );
    await makeRequest("GET", "/api/beautyflow/services");
  } catch (error) {
    // Errors are tracked in metrics
  }
}

/**
 * Simulate payment processing
 */
async function simulatePayment(appointmentId) {
  try {
    const paymentData = {
      appointmentId,
      amount: 350,
      paymentMethod: "PAYFAST",
    };

    await makeRequest("POST", "/api/payments/initiate", paymentData);
    await makeRequest("POST", "/api/payments/confirm", { appointmentId });
  } catch (error) {
    // Errors are tracked in metrics
  }
}

/**
 * Run concurrent simulation
 */
async function runConcurrentSimulation() {
  console.log(`\n🚀 BeautyFlow Load Test Started`);
  console.log(`   Scenario: ${config.scenario}`);
  console.log(`   Concurrent Users: ${config.concurrentUsers}`);
  console.log(`   Duration: ${config.testDuration / 1000}s`);
  console.log(`   Base URL: ${config.baseUrl}\n`);

  const promises = [];
  let activeUsers = 0;

  // Simulate concurrent users
  for (let userId = 1; userId <= config.concurrentUsers; userId++) {
    activeUsers++;

    const userPromise = (async () => {
      for (let i = 0; i < config.bookingsPerUser; i++) {
        // Simulate booking flow
        await simulateBrowsing(userId);
        await simulateBooking(userId);

        // Simulate payment (50% of bookings)
        if (Math.random() > 0.5) {
          await simulatePayment(`appointment-${userId}-${i}`);
        }

        // Random delay between actions
        await new Promise((r) => setTimeout(r, Math.random() * 1000));
      }
    })();

    promises.push(userPromise);

    // Stagger user start times
    await new Promise((r) => setTimeout(r, 200));
  }

  // Wait for all simulations to complete
  await Promise.all(promises);
}

/**
 * Calculate and display metrics
 */
function displayMetrics() {
  const totalTime = (Date.now() - metrics.startTime) / 1000;
  const avgResponseTime =
    metrics.responseTimes.length > 0
      ? Math.round(
          metrics.responseTimes.reduce((a, b) => a + b, 0) /
            metrics.responseTimes.length,
        )
      : 0;

  const sortedTimes = metrics.responseTimes.sort((a, b) => a - b);
  const p50 = sortedTimes[Math.floor(sortedTimes.length * 0.5)] || 0;
  const p95 = sortedTimes[Math.floor(sortedTimes.length * 0.95)] || 0;
  const p99 = sortedTimes[Math.floor(sortedTimes.length * 0.99)] || 0;

  const successRate =
    metrics.totalRequests > 0
      ? ((metrics.successfulRequests / metrics.totalRequests) * 100).toFixed(2)
      : 0;

  console.log("\n📊 Load Test Results");
  console.log("━".repeat(60));
  console.log(`Total Duration: ${totalTime.toFixed(2)}s`);
  console.log(`Total Requests: ${metrics.totalRequests}`);
  console.log(`Successful: ${metrics.successfulRequests} ✅`);
  console.log(`Failed: ${metrics.failedRequests} ❌`);
  console.log(`Success Rate: ${successRate}%`);
  console.log("\n⏱️  Response Times (ms)");
  console.log(`Average: ${avgResponseTime}ms`);
  console.log(`P50 (Median): ${p50}ms`);
  console.log(`P95 (95th %ile): ${p95}ms`);
  console.log(`P99 (99th %ile): ${p99}ms`);
  console.log(`Min: ${Math.min(...metrics.responseTimes)}ms`);
  console.log(`Max: ${Math.max(...metrics.responseTimes)}ms`);

  if (metrics.errors.length > 0) {
    console.log("\n⚠️  Errors Encountered:");
    const errorCounts = {};
    metrics.errors.forEach((err) => {
      errorCounts[err] = (errorCounts[err] || 0) + 1;
    });
    Object.entries(errorCounts).forEach(([err, count]) => {
      console.log(`   ${err}: ${count} times`);
    });
  }

  console.log("\n📈 Performance Assessment");
  console.log("━".repeat(60));

  // Performance thresholds
  const assessments = [];
  if (successRate >= 99) assessments.push("✅ Success rate excellent (≥99%)");
  else if (successRate >= 95)
    assessments.push("⚠️  Success rate acceptable (≥95%)");
  else assessments.push("❌ Success rate needs improvement (<95%)");

  if (p95 < 500) assessments.push("✅ P95 response time excellent (<500ms)");
  else if (p95 < 2000)
    assessments.push("⚠️  P95 response time acceptable (<2000ms)");
  else assessments.push("❌ P95 response time too high (>2000ms)");

  if (avgResponseTime < 200)
    assessments.push("✅ Average response time excellent (<200ms)");
  else if (avgResponseTime < 500)
    assessments.push("⚠️  Average response time acceptable (<500ms)");
  else assessments.push("❌ Average response time too high (>500ms)");

  assessments.forEach((a) => console.log(a));

  console.log("\n" + "━".repeat(60));

  // Overall recommendation
  const passScenario = successRate >= 95 && p95 < 2000;
  if (passScenario) {
    console.log("✅ LOAD TEST PASSED - System ready for production");
  } else {
    console.log("❌ LOAD TEST FAILED - Investigation required");
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    await runConcurrentSimulation();
    displayMetrics();
  } catch (error) {
    console.error("Load test error:", error);
    process.exit(1);
  }
}

// Run test
main()
  .then(() => {
    console.log("\n✅ Load test completed\n");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
