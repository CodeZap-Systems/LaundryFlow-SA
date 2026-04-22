const axios = require('axios');

(async () => {
  try {
    // Login first
    const loginRes = await axios.post('http://localhost:3000/api/auth/login', {
      phone: '+27100000000',
      password: 'admin123456'
    });
    const token = loginRes.data.token;

    // Test 3: Register
    console.log('\n❌ Test 3: POST /api/auth/register');
    try {
      const registerRes = await axios.post('http://localhost:3000/api/auth/register', {
        name: 'Test Customer New',
        phone: '+27821234567',
        email: 'testcustomer@example.com',
        password: 'TestPass123!',
      });
      console.log('Response:', registerRes.data);
    } catch(e) {
      console.log('Error:', e.response?.data || e.message);
    }

    // Test 8: Daily Report
    console.log('\n❌ Test 8: GET /api/reports/daily');
    try {
      const today = new Date().toISOString().split('T')[0];
      const reportRes = await axios.get(`http://localhost:3000/api/reports/daily?date=${today}`, {
        headers: { Authorization: 'Bearer ' + token }
      });
      console.log('Response:', reportRes.data);
    } catch(e) {
      console.log('Error:', e.response?.data || e.message);
    }

    // Test 9: Weekly Report
    console.log('\n❌ Test 9: GET /api/reports/weekly');
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - startDate.getDay()); // Start of week
      const weeklyRes = await axios.get(`http://localhost:3000/api/reports/weekly?start=${startDate.toISOString().split('T')[0]}`, {
        headers: { Authorization: 'Bearer ' + token }
      });
      console.log('Response:', weeklyRes.data);
    } catch(e) {
      console.log('Error:', e.response?.data || e.message);
    }

    // Test 10: Monthly Report  
    console.log('\n❌ Test 10: GET /api/reports/monthly');
    try {
      const now = new Date();
      const monthlyRes = await axios.get(`http://localhost:3000/api/reports/monthly?year=${now.getFullYear()}&month=${now.getMonth() + 1}`, {
        headers: { Authorization: 'Bearer ' + token }
      });
      console.log('Response:', monthlyRes.data);
    } catch(e) {
      console.log('Error:', e.response?.data || e.message);
    }
  } catch(e) {
    console.error('Fatal error:', e.message);
  }
})();
