const axios = require('axios');

(async () => {
  try {
    const loginRes = await axios.post('http://localhost:3000/api/auth/login', {
      phone: '+27100000000',
      password: 'admin123456'
    });
    const token = loginRes.data.token;
    console.log('Login successful, token:', token.substring(0, 20) + '...');
    
    const ordersRes = await axios.get('http://localhost:3000/api/orders', {
      headers: { Authorization: 'Bearer ' + token }
    });
    console.log('\nOrders response structure:');
    console.log(JSON.stringify(ordersRes.data, null, 2).substring(0, 500));
    
  } catch(e) {
    console.error('Error:', e.response?.data || e.message);
  }
})();
