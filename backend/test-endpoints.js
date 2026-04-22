const axios = require('axios');

const API_BASE = 'http://localhost:3000';
let token = null;

async function runTests() {
  console.log('🧪 Testing LaundryFlow API Endpoints...\n');
  
  try {
    // Test 1: Health check
    console.log('1️⃣ Testing /health endpoint...');
    const healthRes = await axios.get(`${API_BASE}/health`);
    console.log(`   ✅ Health: ${healthRes.data.status}\n`);

    // Test 2: Admin login
    console.log('2️⃣ Testing POST /api/auth/login...');
    const loginRes = await axios.post(`${API_BASE}/api/auth/login`, {
      phone: '+27100000000',
      password: 'admin123456',
    });
    token = loginRes.data.token;
    console.log(`   ✅ Login successful - Token: ${token.substring(0, 30)}...\n`);

    // Test 3: Get orders
    console.log('3️⃣ Testing GET /api/orders...');
    const ordersRes = await axios.get(`${API_BASE}/api/orders`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    console.log(`   ✅ Orders retrieved: ${ordersRes.data.data.length} orders found\n`);

    // Test 4: Get drivers
    console.log('4️⃣ Testing GET /api/drivers...');
    const driversRes = await axios.get(`${API_BASE}/api/drivers`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    console.log(`   ✅ Drivers retrieved: ${driversRes.data.data.length} drivers found\n`);

    // Test 5: Get reports
    console.log('5️⃣ Testing GET /api/reports/daily...');
    const reportsRes = await axios.get(`${API_BASE}/api/reports/daily`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    console.log(`   ✅ Daily report: ${reportsRes.data.data.totalOrders} orders today\n`);

    // Test 6: Get users
    console.log('6️⃣ Testing GET /api/users...');
    const usersRes = await axios.get(`${API_BASE}/api/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    console.log(`   ✅ Users retrieved: ${usersRes.data.data.length} users found\n`);

    console.log('✨ All basic tests passed!\n');
    console.log('📊 SUMMARY:');
    console.log('   ✅ Backend running');
    console.log('   ✅ Authentication working');
    console.log('   ✅ Orders endpoint working');
    console.log('   ✅ Drivers endpoint working');
    console.log('   ✅ Reports endpoint working');
    console.log('   ✅ Users endpoint working');
    console.log('\n🎉 Ready for Phase 1: Launch!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Test failed:',  error.response?.data || error.message);
    process.exit(1);
  }
}

runTests();
