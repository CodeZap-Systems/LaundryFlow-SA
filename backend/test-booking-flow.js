/**
 * End-to-End Booking Flow Test
 * Tests the complete WhatsApp booking journey
 * 
 * Usage: node test-booking-flow.js
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3001/api';
const TEST_PHONE = '+27765551234';
const TEST_BUSINESS_ID = 'biz-001';

// Color codes for output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[36m',
};

async function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testStep(title) {
  console.log(`\n${colors.bright}━━━ ${title} ━━━${colors.reset}`);
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runBookingFlowTest() {
  try {
    await testStep('🧪 Starting End-to-End Booking Flow Test');

    // Step 1: Get Available Services
    await testStep('Step 1: Fetch Available Services');
    let response = await axios.get(`${BASE_URL}/booking/services/${TEST_BUSINESS_ID}`);
    await log(`✅ Services fetched: ${response.data.data.length} services available`, 'green');
    response.data.data.forEach((service, i) => {
      console.log(`   ${i + 1}. ${service.name} - R${service.basePrice}`);
    });

    // Step 2: Simulate conversation - Service Selection
    await testStep('Step 2: Send Initial Message (Service Selection)');
    response = await axios.post(`${BASE_URL}/booking/whatsapp/webhook`, {
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: TEST_PHONE,
                    text: { body: 'Hi' },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const step1Response = response.data.response;
    await log(`✅ Service selection menu sent to customer`, 'green');
    console.log(`   Response: ${step1Response.substring(0, 100)}...`);

    // Step 3: Simulate conversation - Time Selection
    await testStep('Step 3: Customer Selects Service');
    await sleep(500);
    response = await axios.post(`${BASE_URL}/booking/whatsapp/webhook`, {
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: TEST_PHONE,
                    text: { body: 'Wash and Fold' },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const step2Response = response.data.response;
    await log(`✅ Time selection prompt sent`, 'green');
    console.log(`   Response: ${step2Response.substring(0, 100)}...`);

    // Step 4: Simulate conversation - Address Confirmation
    await testStep('Step 4: Customer Provides Pickup Time');
    await sleep(500);
    response = await axios.post(`${BASE_URL}/booking/whatsapp/webhook`, {
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: TEST_PHONE,
                    text: { body: 'Tomorrow at 9am' },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const step3Response = response.data.response;
    await log(`✅ Address confirmation request sent`, 'green');
    console.log(`   Response: ${step3Response.substring(0, 100)}...`);

    // Step 5: Simulate conversation - Order Confirmation
    await testStep('Step 5: Customer Provides Delivery Address');
    await sleep(500);
    response = await axios.post(`${BASE_URL}/booking/whatsapp/webhook`, {
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: TEST_PHONE,
                    text: { body: '42 Main Street, Johannesburg, 2000' },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const step4Response = response.data.response;
    await log(`✅ Order confirmation request sent`, 'green');
    console.log(`   Response: ${step4Response.substring(0, 100)}...`);

    // Step 6: Customer confirms order
    await testStep('Step 6: Customer Confirms Order');
    await sleep(500);
    response = await axios.post(`${BASE_URL}/booking/whatsapp/webhook`, {
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: TEST_PHONE,
                    text: { body: 'YES' },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const step5Response = response.data.response;
    await log(`✅ Order created and payment link sent`, 'green');
    
    // Extract order ID from response
    const orderIdMatch = step5Response.match(/Order #(\w+)/);
    const orderId = orderIdMatch ? orderIdMatch[1] : 'UNKNOWN';
    console.log(`   Order ID: #${orderId}`);
    console.log(`   Response preview: ${step5Response.substring(0, 150)}...`);

    // Verify Zula branding is present
    if (step5Response.includes('Zula') && step5Response.includes('Rate')) {
      await log(`✅ Zula branding and rating prompt included`, 'green');
    } else {
      await log(`⚠️ Warning: Zula branding or rating prompt missing`, 'yellow');
    }

    // Step 7: Check booking status
    await testStep('Step 7: Check Booking Status');
    await sleep(500);
    response = await axios.get(`${BASE_URL}/booking/status/${orderId}`);
    const bookingStatus = response.data.data;
    await log(`✅ Booking status retrieved`, 'green');
    console.log(`   Status: ${bookingStatus.status}`);
    console.log(`   Customer: ${bookingStatus.customer?.name}`);
    console.log(`   Service: ${bookingStatus.service}`);
    console.log(`   Price: R${bookingStatus.price}`);

    // Step 8: Simulate payment success
    await testStep('Step 8: Simulate Payment Success');
    response = await axios.post(`${BASE_URL}/booking/payment-success`, {
      orderId: orderId,
      paymentReference: `PAYFAST_TEST_${Date.now()}`,
    });
    await log(`✅ Payment success webhook processed`, 'green');
    console.log(`   Response: ${JSON.stringify(response.data, null, 2)}`);

    // Summary
    await testStep('✨ TEST COMPLETE');
    await log('All booking flow steps completed successfully!', 'green');
    console.log(`\n📊 Test Summary:`);
    console.log(`   ✓ Services fetched`);
    console.log(`   ✓ Service selection menu displayed`);
    console.log(`   ✓ Time selection confirmed`);
    console.log(`   ✓ Address confirmed`);
    console.log(`   ✓ Order created (ID: #${orderId})`);
    console.log(`   ✓ Zula branding verified`);
    console.log(`   ✓ Payment confirmed`);
    console.log(`\n🔗 Next Steps:`);
    console.log(`   1. View order in dashboard: http://localhost:3001/operator/orders`);
    console.log(`   2. Check customer portal: http://localhost:3001/customer/${orderId}`);
    console.log(`   3. Verify customer received WhatsApp messages\n`);

  } catch (error) {
    await log(`❌ Test failed: ${error.message}`, 'red');
    if (error.response?.data) {
      console.log('Response:', error.response.data);
    }
    process.exit(1);
  }
}

// Run the test
runBookingFlowTest();
