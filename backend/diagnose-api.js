const axios = require('axios');

const API = 'http://localhost:3000';

async function diagnose() {
  console.log('🔍 DIAGNOSTIC: Check actual API response formats\n');

  try {
    // Get admin token
    const loginRes = await axios.post(`${API}/api/auth/login`, {
      phone: '+27100000000',
      password: 'admin123456',
    });
    const adminToken = loginRes.data.token;
    console.log('✅ Admin login successful\n');

    // Check orders response
    console.log('📦 GET /api/orders response:');
    const ordersRes = await axios.get(`${API}/api/orders`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    console.log(JSON.stringify(ordersRes.data, null, 2).substring(0, 500));
    console.log('\n');

    // Check users/drivers response
    console.log('🚗 GET /api/users/drivers response:');
    const driversRes = await axios.get(`${API}/api/users/drivers`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    console.log(JSON.stringify(driversRes.data, null, 2).substring(0, 500));
    console.log('\n');

    // Check users/customers response
    console.log('👥 GET /api/users/customers response:');
    const customersRes = await axios.get(`${API}/api/users/customers`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    console.log(JSON.stringify(customersRes.data, null, 2).substring(0, 500));
    console.log('\n');

    // Check user/me response
    console.log('🧑 GET /api/users/me response:');
    const meRes = await axios.get(`${API}/api/users/me`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    console.log(JSON.stringify(meRes.data, null, 2).substring(0, 500));
    console.log('\n');

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }

  process.exit(0);
}

diagnose();
