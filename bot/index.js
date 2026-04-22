require('dotenv').config();
const express = require('express');
const axios = require('axios');

const app = express();
app.use(express.json());

// Conversation state machine (in-memory storage)
const conversationState = {};

// Service mapping
const serviceMap = {
  '1': 'WASH_FOLD',
  '2': 'IRONING',
  '3': 'DRY_CLEANING',
};

const serviceNames = {
  WASH_FOLD: 'Wash & Fold',
  IRONING: 'Ironing',
  DRY_CLEANING: 'Dry Cleaning',
};

/**
 * Helper: Format date as YYYY-MM-DD
 */
function formatDate(date) {
  return date.toISOString().split('T')[0];
}

/**
 * Helper: Fetch available time slots from backend
 */
async function getAvailableTimeSlots(date) {
  try {
    const dateString = formatDate(date);
    const response = await axios.get(
      `${process.env.BACKEND_URL}/api/scheduling/available-slots?date=${dateString}`
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching time slots:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Helper: Check if load shedding is scheduled during a time window
 */
async function checkLoadShedding(startTime, endTime) {
  try {
    const response = await axios.get(
      `${process.env.BACKEND_URL}/api/scheduling/check-load-shedding?startTime=${encodeURIComponent(startTime)}&endTime=${encodeURIComponent(endTime)}`
    );
    return response.data;
  } catch (error) {
    console.error('Error checking load shedding:', error.response?.data || error.message);
    return { hasOutage: false };
  }
}

/**
 * Send message via WhatsApp Cloud API
 */
async function sendMessage(to, text) {
  try {
    const response = await axios.post(
      `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: { body: text },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        },
      }
    );
    console.log(`Message sent to ${to}:`, response.data);
    return response.data;
  } catch (error) {
    console.error('Error sending message:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Create order in backend
 */
async function createOrder(phoneNumber, orderData) {
  try {
    const response = await axios.post(
      `${process.env.BACKEND_URL}/api/orders`,
      {
        phone: phoneNumber,
        service: orderData.service,
        pickupAddress: orderData.address,
        pickupTime: orderData.time,
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error creating order:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Handle incoming messages
 */
function handleMessage(phoneNumber, messageText) {
  const normalizedText = messageText.toUpperCase().trim();
  let userState = conversationState[phoneNumber];

  // Initialize state if not exists
  if (!userState) {
    userState = conversationState[phoneNumber] = {
      state: 'ENTRY',
      pickupType: null,
      service: null,
      address: null,
      time: null,
    };
  }

  try {
    switch (userState.state) {
      case 'ENTRY':
        sendMessage(
          phoneNumber,
          'Welcome to LaundryFlow 🧺!\nHow would you like to use our service?\n1. Drop-off\n2. Pickup & Delivery'
        );
        userState.state = 'SELECT_TYPE';
        break;

      case 'SELECT_TYPE':
        if (normalizedText === '1') {
          userState.pickupType = 'DROPOFF';
          userState.state = 'WELCOME';
          sendMessage(
            phoneNumber,
            'Great! You chose Drop-off.\nReply with a number:\n1. Wash & Fold\n2. Ironing\n3. Dry Cleaning'
          );
        } else if (normalizedText === '2') {
          userState.pickupType = 'PICKUP';
          userState.state = 'WELCOME';
          sendMessage(
            phoneNumber,
            'Great! You chose Pickup & Delivery.\nReply with a number:\n1. Wash & Fold\n2. Ironing\n3. Dry Cleaning'
          );
        } else {
          sendMessage(phoneNumber, 'Please reply 1 for Drop-off or 2 for Pickup & Delivery.');
        }
        break;

      case 'SELECT_SERVICE':
        if (normalizedText === '1' || normalizedText === '2' || normalizedText === '3') {
          userState.service = serviceMap[normalizedText];
          userState.state = 'ENTER_ADDRESS';
          if (userState.pickupType === 'DROPOFF') {
            sendMessage(phoneNumber, 'Please send your drop-off location:');
          } else {
            sendMessage(phoneNumber, 'Please send your pickup & delivery address:');
          }
        } else {
          sendMessage(phoneNumber, 'Invalid choice. Please reply with 1, 2, or 3.');
        }
        break;

      case 'ENTER_ADDRESS':
        userState.address = messageText;
        userState.pickupDate = new Date(); // Today's date for slot fetching
        userState.state = 'SELECT_TIME';
        
        // Fetch available slots asynchronously
        (async () => {
          try {
            const slotData = await getAvailableTimeSlots(userState.pickupDate);
            let message = 'Choose a pickup time:\n';
            
            if (slotData.allBlockedToday && slotData.tomorrowSlots && slotData.tomorrowSlots.length > 0) {
              // All slots today blocked, offer tomorrow
              message = 'No slots available today due to load shedding.\nAvailable tomorrow:\n';
              userState.slots = slotData.tomorrowSlots;
              userState.pickupDate = new Date(userState.pickupDate.getTime() + 24 * 60 * 60 * 1000); // Use tomorrow
              
              slotData.tomorrowSlots.forEach((slot, index) => {
                const hour = new Date(slot.time).getHours();
                message += `${index + 1}. Tomorrow ${hour}:00 ✅\n`;
              });
            } else {
              // Format today's slots with status indicators
              userState.slots = slotData.availableSlots;
              slotData.availableSlots.forEach((slot, index) => {
                const hour = new Date(slot.time).getHours();
                const isToday = formatDate(new Date(slot.time)) === formatDate(new Date());
                const dayPrefix = isToday ? 'Today' : 'Tomorrow';
                
                if (slot.status === 'AVAILABLE') {
                  message += `${index + 1}. ${dayPrefix} ${hour}:00 ✅\n`;
                } else if (slot.status === 'RISKY') {
                  message += `${index + 1}. ${dayPrefix} ${hour}:00 ⚠️ (near load shedding)\n`;
                }
              });
            }
            
            sendMessage(phoneNumber, message);
          } catch (error) {
            console.error('Error fetching slots:', error);
            sendMessage(phoneNumber, 'Sorry, I could not load pickup times. Please try again later.');
            userState.state = 'ENTER_ADDRESS'; // Reset state
          }
        })();
        break;

      case 'SELECT_TIME':
        // Validate selection against fetched slots
        const slotIndex = parseInt(normalizedText) - 1;
        
        if (slotIndex >= 0 && slotIndex < userState.slots.length) {
          const selectedSlot = userState.slots[slotIndex];
          
          // Store the full slot details
          userState.time = selectedSlot.label;
          userState.timeValue = selectedSlot.time;
          userState.slotStatus = selectedSlot.status;
          userState.state = 'CONFIRM';
          
          const confirmMessage = `Confirm your order? 📋\nService: ${serviceNames[userState.service]}\nAddress: ${userState.address}\nTime: ${userState.time}${
            userState.slotStatus === 'RISKY'
              ? '\n⚠️ Warning: Load shedding scheduled near this time'
              : ''
          }\nReply YES to confirm or NO to cancel`;
          sendMessage(phoneNumber, confirmMessage);
        } else {
          sendMessage(phoneNumber, 'Invalid choice. Please reply with a valid slot number.');
        }
        break;

      case 'CONFIRM':
        if (normalizedText === 'YES') {
          // Check for load shedding before creating order
          (async () => {
            try {
              const pickupStart = userState.timeValue;
              const pickupEnd = new Date(new Date(pickupStart).getTime() + 2 * 60 * 60 * 1000).toISOString();
              const loadSheddingCheck = await checkLoadShedding(pickupStart, pickupEnd);
              
              // Create order in backend
              const order = await createOrder(phoneNumber, {
                service: userState.service,
                address: userState.address,
                time: userState.timeValue,
                pickupType: userState.pickupType,
              });
              
              const orderId = order.id ? order.id.slice(0, 8).toUpperCase() : 'PENDING';
              let confirmationMessage = `Order confirmed! 🎉 Your order ID is #${orderId}.\nWe'll send updates as your laundry progresses!`;
              
              // Add load shedding warning if applicable
              if (loadSheddingCheck.hasOutage) {
                confirmationMessage += `\n\n⚡ Note: Load shedding scheduled during your pickup.\nOur driver will still collect on time.\nWashing may be delayed by 2-3 hours.`;
              }
              
              sendMessage(phoneNumber, confirmationMessage);
              delete conversationState[phoneNumber];
            } catch (error) {
              console.error('Order creation failed:', error);
              sendMessage(phoneNumber, 'Sorry, order creation failed. Please try again.');
            }
          })();
        } else if (normalizedText === 'NO') {
          sendMessage(
            phoneNumber,
            'Order cancelled. Send any message to start again.'
          );
          delete conversationState[phoneNumber];
        } else {
          sendMessage(phoneNumber, 'Please reply YES to confirm or NO to cancel.');
        }
        break;

      default:
        sendMessage(phoneNumber, 'Something went wrong. Please try again.');
        delete conversationState[phoneNumber];
    }
  } catch (error) {
    console.error('Error handling message:', error);
    sendMessage(
      phoneNumber,
      'Sorry, something went wrong. Please try again later.'
    );
  }
}

/**
 * GET /webhook - Meta verification
 */
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
    console.log('Webhook verified');
    res.status(200).send(challenge);
  } else {
    console.log('Webhook verification failed');
    res.status(403).send('Forbidden');
  }
});

/**
 * POST /webhook - Receive messages
 */
app.post('/webhook', (req, res) => {
  const body = req.body;

  if (body.object === 'whatsapp_business_account') {
    const entries = body.entry || [];

    entries.forEach((entry) => {
      const changes = entry.changes || [];

      changes.forEach((change) => {
        if (change.field === 'messages') {
          const messages = change.value.messages || [];
          const contacts = change.value.contacts || [];

          messages.forEach((message) => {
            if (message.type === 'text') {
              const phoneNumber = message.from;
              const messageText = message.text.body;

              console.log(`Received message from ${phoneNumber}: ${messageText}`);
              handleMessage(phoneNumber, messageText);
            }
          });
        }
      });
    });

    // Send 200 OK to acknowledge receipt
    res.status(200).send({ status: 'ok' });
  } else {
    res.status(404).send('Not Found');
  }
});

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Start server
const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`WhatsApp bot running on port ${PORT}`);
  console.log(`Webhook URL: http://localhost:${PORT}/webhook`);
});
