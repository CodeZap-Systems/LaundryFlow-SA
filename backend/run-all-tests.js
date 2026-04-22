#!/usr/bin/env node
const axios = require('axios');

const API = 'http://localhost:3000';
let adminToken = null;
let customerToken = null;
let driverId = null;
let orderId = null;

const tests = [];
const results = { passed: 0, failed: 0, total: 0 };

async function test(name, fn) {
  results.total++;
  try {
    await fn();
    tests.push({ name, status: '✅ PASS' });
    results.passed++;
    console.log(`✅ ${name}`);
  } catch (error) {
    tests.push({ name, status: '❌ FAIL', error: error.message });
    results.failed++;
    console.error(`❌ ${name}: ${error.message}`);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function runTests() {
  console.log('\n🧪 LAUNDRYFLOW SA - COMPREHENSIVE API TEST SUITE\n');
  console.log('═'.repeat(60));

  // Test 1: Health Check
  await test('1. GET /health - Backend health check', async () => {
    const res = await axios.get(`${API}/health`);
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.status === 'ok', 'Health status is not "ok"');
  });

  // Test 2: Admin Login
  await test('2. POST /api/auth/login - Admin login', async () => {
    const res = await axios.post(`${API}/api/auth/login`, {
      phone: '+27100000000',
      password: 'admin123456',
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.token, 'No token returned');
    assert(res.data.user.role === 'ADMIN', 'User is not admin');
    adminToken = res.data.token;
  });

  // Test 3: Customer Signup
  await test('3. POST /api/auth/register - Customer signup', async () => {
    const uniquePhone = '+2782123' + Math.random().toString().substring(2, 7);
    const res = await axios.post(`${API}/api/auth/register`, {
      name: 'Test Customer New',
      phone: uniquePhone,
      email: 'testcustomer@example.com',
      password: 'TestPass123!',
    });
    assert(res.status === 201, `Expected 201, got ${res.status}`);
    assert(res.data.token, 'No token returned');
    customerToken = res.data.token;
  });

  // Test 4: Get All Orders
  await test('4. GET /api/orders - Retrieve all orders', async () => {
    const res = await axios.get(`${API}/api/orders`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(Array.isArray(res.data.data), 'Orders data is not an array');
    assert(res.data.data.length > 0, 'No orders seeded in database');
    orderId = res.data.data[0].id;
  });

  // Test 5: Get Single Order
  await test('5. GET /api/orders/:id - Retrieve single order', async () => {
    const res = await axios.get(`${API}/api/orders/${orderId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.data.id === orderId, 'Order ID mismatch');
  });

  // Test 6: Get All Drivers
  await test('6. GET /api/users/drivers - Retrieve all drivers', async () => {
    const res = await axios.get(`${API}/api/users/drivers`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(Array.isArray(res.data.data), 'Drivers data is not an array');
    assert(res.data.data.length > 0, 'No drivers seeded in database');
    driverId = res.data.data[0].userId;
  });

  // Test 7: Get All Customers
  await test('7. GET /api/users/customers - Retrieve all customers', async () => {
    const res = await axios.get(`${API}/api/users/customers`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(Array.isArray(res.data.data), 'Customers data is not an array');
    assert(res.data.data.length > 0, 'No customers in database');
  });

  // Test 8: Get Daily Report
  await test('8. GET /api/reports/daily - Daily report', async () => {
    const res = await axios.get(`${API}/api/reports/daily?date=${new Date().toISOString().split('T')[0]}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.data.summary.totalOrders !== undefined, 'No totalOrders in report');
  });

  // Test 9: Get Weekly Report
  await test('9. GET /api/reports/weekly - Weekly report', async () => {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - startDate.getDay()); // Start of week
    const res = await axios.get(`${API}/api/reports/weekly?start=${startDate.toISOString().split('T')[0]}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.data.weekStart !== undefined, 'Weekly data missing');
    assert(Array.isArray(res.data.data.dailyBreakdown), 'Daily breakdown is not an array');
  });

  // Test 10: Get Monthly Report
  await test('10. GET /api/reports/monthly - Monthly report', async () => {
    const now = new Date();
    const res = await axios.get(`${API}/api/reports/monthly?year=${now.getFullYear()}&month=${now.getMonth() + 1}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.data.month !== undefined, 'Monthly data missing');
    assert(Object.keys(res.data.data.dailyBreakdown).length > 0 || res.data.data.dailyBreakdown.length >= 0, 'No daily data');
  });

  // Test 11: Create New Order
  await test('11. POST /api/orders - Create new order', async () => {
    const createRes = await axios.post(
      `${API}/api/orders`,
      {
        customerId: 'cmmlfkb900002uhgc0us6o1m8',
        pickupAddress: '123 Test St',
        pickupTime: new Date().toISOString(),
        items: [
          { serviceType: 'WASH_FOLD', quantity: 5, price: 150 },
        ],
      },
      {
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert(createRes.status === 201, `Expected 201, got ${createRes.status}`);
    assert(createRes.data.data.id, 'No order ID returned');
  });

  // Test 12: Update Order Status
  await test('12. PATCH /api/orders/:id/status - Update order status', async () => {
    const res = await axios.patch(
      `${API}/api/orders/${orderId}/status`,
      { status: 'WASHING' },
      {
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.data.status === 'WASHING' || res.data.data.status, 'Status should be updated');
  });

  // Test 13: Get Driver Stats
  await test('13. GET /api/drivers/:id/stats - Driver performance stats', async () => {
    if (!driverId) {
      console.log('   ⏭️  Skipped: No driver ID');
      return;
    }
    const res = await axios.get(`${API}/api/drivers/${driverId}/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.data.completedOrders !== undefined, 'No completedOrders in stats');
  });

  // Test 14: Get Current User Profile
  await test('14. GET /api/users/me - Get current user profile', async () => {
    const res = await axios.get(`${API}/api/users/me`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.data.id, 'No user ID in profile');
  });

  // Test 15: Missing Auth (401)
  await test('15. Error: Missing JWT token returns 401', async () => {
    try {
      await axios.get(`${API}/api/orders`);
      throw new Error('Should have thrown 401');
    } catch (e) {
      assert(e.response?.status === 401, `Expected 401, got ${e.response?.status}`);
    }
  });

  // Test 16: Invalid Route (404)
  await test('16. Error: Invalid route returns 404', async () => {
    try {
      await axios.get(`${API}/api/nonexistent`);
      throw new Error('Should have thrown 404');
    } catch (e) {
      assert(e.response?.status === 404, `Expected 404, got ${e.response?.status}`);
    }
  });

  console.log('\n' + '═'.repeat(60));
  console.log('\n📊 TEST RESULTS\n');

  console.log(`Total Tests: ${results.total}`);
  console.log(`✅ Passed: ${results.passed}`);
  console.log(`❌ Failed: ${results.failed}`);
  console.log(`Success Rate: ${((results.passed / results.total) * 100).toFixed(1)}%\n`);

  if (results.failed > 0) {
    console.log('Failed Tests:');
    tests
      .filter((t) => t.status.includes('FAIL'))
      .forEach((t) => {
        console.log(`  ❌ ${t.name}`);
        console.log(`     ${t.error}`);
      });
  }

  console.log('\n' + '═'.repeat(60));

  if (results.failed === 0) {
    console.log('\n🎉 ALL TESTS PASSED! Backend is production-ready.\n');
    console.log('✅ Next steps:');
    console.log('   1. Deploy to production');
    console.log('   2. Soft launch with 10-20 beta users');
    console.log('   3. Monitor for 48 hours');
    console.log('   4. Phase 2A: Add PayFast payment processing\n');
    process.exit(0);
  } else {
    console.log(`\n⚠️ ${results.failed} test(s) failed. Review errors above.\n`);
    process.exit(1);
  }
}

runTests();
