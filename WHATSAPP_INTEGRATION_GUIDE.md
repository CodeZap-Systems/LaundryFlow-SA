# WhatsApp Integration Setup Guide - LaundryFlow SA

**Status:** ✅ **Backend Implementation Complete**  
**Date:** March 14, 2026  
**Integration Type:** Meta WhatsApp Business API  

---

## 📋 What's Been Configured

### Backend Components Created:
1. ✅ **WhatsApp Service** (`backend/src/services/whatsapp.js`)
   - Send template messages (pre-approved by Meta)
   - Send text messages (24-hour window only)
   - Mark messages as read
   - Webhook verification

2. ✅ **WhatsApp Routes** (`backend/src/routes/whatsapp.js`)
   - GET `/api/whatsapp/webhook` - Webhook verification
   - POST `/api/whatsapp/webhook` - Receive messages/delivery status
   - POST `/api/whatsapp/send` - Send messages (test endpoint)
   - GET `/api/whatsapp/health` - Health check

3. ✅ **Order Status Integration** (`backend/src/controllers/orders.js`)
   - Triggers WhatsApp on: `PICKED_UP`, `READY`, `COMPLETED`
   - Auto-sends notifications when order status changes
   - Non-blocking (won't fail order if WhatsApp fails)

4. ✅ **Environment Variables** (`.env`)
   - `WHATSAPP_PHONE_ID` = 1100193856500220
   - `WHATSAPP_ACCESS_TOKEN` = (configured)
   - `WHATSAPP_BUSINESS_ACCOUNT_ID` = 1750889252555262
   - `WHATSAPP_WEBHOOK_VERIFY_TOKEN` = laundryflow_whatsapp_webhook_secret_2026

---

## 🚀 Next Steps: Set Up Webhook in Meta

### Step 1: Create Pre-Approved Message Templates

Before webhooks work, you need to create message templates in Meta. Go to:
**https://business.facebook.com/wa/manage/message-templates/**

Create these 3 templates:

#### Template 1: Order Picked Up
```
Name: order_picked_up
Category: ALERT
Language: English
Body: Your order {{1}} has been picked up. 📦 
      Estimated delivery: Soon
```

#### Template 2: Order Ready
```
Name: order_ready
Category: ALERT
Language: English
Body: Your laundry is ready! Order {{1}} 
      available for pickup. ✅
```

#### Template 3: Order Completed
```
Name: order_completed
Category: TRANSACTIONAL
Language: English
Body: Thank you! Order {{1}} completed. 
      You earned {{2}} loyalty points! 🎉
```

**Status Check:** Once created, templates will show as "Approved" (usually within hours).

---

### Step 2: Set Up Webhook

#### Option A: Testing with ngrok (Recommended for Development)

**1. Install ngrok:**
```bash
# Download from https://ngrok.com/download
# Or if using chocolatey:
choco install ngrok

# Or using npm:
npm install -g ngrok
```

**2. Start ngrok tunnel:**
```bash
ngrok http 3000
# Output will show:
# Forwarding    https://abc123.ngrok.io -> http://localhost:3000
```

**3. Copy the HTTPS URL** (e.g., `https://abc123.ngrok.io`)

**4. Go to Meta Webhook Configuration:**
- URL: **https://business.facebook.com/wa/manage/webhooks/**
- Webhook URL: `https://abc123.ngrok.io/api/whatsapp/webhook`
- Verify Token: `laundryflow_whatsapp_webhook_secret_2026`
- Click "Verify and Save"

**5. Subscribe to Events:**
- Select: `messages`
- Select: `message_status`
- Click "Save"

**Note:** ngrok tunnel changes each time you restart. Update the webhook URL whenever you restart ngrok.

---

#### Option B: Production Deployment (With HTTPS)

If deploying to production (e.g., Render, AWS, etc.):

**1. Ensure HTTPS is enabled** on your server
   - Render: Automatic HTTPS ✅
   - Self-hosted: Use Let's Encrypt with Nginx

**2. Set Webhook URL:**
   - URL: `https://yourdomain.com/api/whatsapp/webhook`
   - Verify Token: `laundryflow_whatsapp_webhook_secret_2026`
   - Click "Verify and Save"

**3. Subscribe to Events:**
   - Select: `messages`
   - Select: `message_status`
   - Click "Save"

---

## 🧪 Testing the Integration

### Manual Test 1: Send a Message via API

```bash
curl -X POST http://localhost:3000/api/whatsapp/send \
  -H "Content-Type: application/json" \
  -d {
    "phoneNumber": "+27810000001",
    "message": "Hello from LaundryFlow! This is a test message."
  }
```

**Expected Response:**
```json
{
  "success": true,
  "messageId": "wamid.xxx..."
}
```

---

### Manual Test 2: Test Order Status Notifications

1. **Get an order ID:**
```bash
curl http://localhost:3000/api/orders \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

2. **Update order status to PICKED_UP:**
```bash
curl -X PATCH http://localhost:3000/api/orders/ORDER_ID/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d { "status": "PICKED_UP" }
```

3. **Check logs:**
```bash
# Look for:
# ✅ WHATSAPP MESSAGE SENT SUCCESSFULLY
# or
# ⚠️ WhatsApp credentials not configured
```

---

### Manual Test 3: Test Webhook Verification

```bash
curl "http://localhost:3000/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=laundryflow_whatsapp_webhook_secret_2026&hub.challenge=test_challenge_string"
```

**Expected Response:**
```
test_challenge_string
```

---

## 📊 Message Flow Diagram

```
LaundryFlow Backend
    ↓
Order Status Changed (PICKED_UP/READY/COMPLETED)
    ↓
updateOrderStatus() in Controller
    ↓
whatsappService.notifyOrderStatusChange()
    ↓
whatsappService.sendTemplateMessage()
    ↓
Meta WhatsApp API
    ↓
Customer's WhatsApp Inbox
```

---

## 🔔 What Customers Will Receive

### When Order is PICKED_UP:
```
📦 Your order ABC12345 has been picked up. 
Estimated delivery: Soon
```

### When Order is READY:
```
✅ Your laundry is ready! Order ABC12345 
available for pickup.
```

### When Order is COMPLETED:
```
🎉 Thank you! Order ABC12345 completed. 
You earned 150 loyalty points!
```

---

## ⚙️ Message Template Parameters

Templates use `{{1}}`, `{{2}}`, etc. for variables:

| Placeholder | Template | Value |
|------------|----------|-------|
| {{1}} | All | Order ID (first 8 chars) |
| {{2}} | order_completed | Loyalty points earned |

---

## 🐛 Troubleshooting

### Issue: "Webhook verification failed"
**Solution:** Check that the verify token matches exactly:
- In `.env`: `laundryflow_whatsapp_webhook_secret_2026`
- In Meta webhook setup: Must match exactly

### Issue: "WhatsApp credentials not configured"
**Solution:** Verify `.env` file has:
```
WHATSAPP_PHONE_ID=1100193856500220
WHATSAPP_ACCESS_TOKEN=EAAL...
WHATSAPP_BUSINESS_ACCOUNT_ID=1750889252555262
```

### Issue: "Message template not found"
**Solution:** 
- Go to https://business.facebook.com/wa/manage/message-templates/
- Ensure templates are created and **APPROVED** status
- Wait if showing "Pending approval"
- Template names must match exactly (case-sensitive):
  - `order_picked_up`
  - `order_ready`
  - `order_completed`

### Issue: "Template not recognized for this language"
**Solution:** Create templates in English (en) language only.

### Issue: All messages failing
**Solution 1:** Check Access Token is correct and not expired
```bash
curl https://graph.instagram.com/v18.0/me/accounts \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Solution 2:** Verify Phone Number ID is correct
```bash
curl https://graph.instagram.com/v18.0/YOUR_PHONE_ID/info \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 📈 Monitoring

### Check Service Health:
```bash
curl http://localhost:3000/api/whatsapp/health
# Response: { "status": "WhatsApp service running", "phoneNumberId": "..." }
```

### View Logs:
```bash
# Watch backend logs for WhatsApp activity
# Look for: 📱 Sending WhatsApp message to...
# And: ✅ WhatsApp message sent successfully
```

---

## 🚀 Deployment Checklist

- [ ] Create 3 message templates in Meta (approved status)
- [ ] Set up webhook in Meta Business Manager
- [ ] Configure Callback URL (ngrok for dev, HTTPS for prod)
- [ ] Set Verify Token: `laundryflow_whatsapp_webhook_secret_2026`
- [ ] Subscribe to: `messages` and `message_status` events
- [ ] Test with manual API call
- [ ] Test with order status update
- [ ] Monitor for 24 hours for any errors
- [ ] Document customer phone numbers format (must be E.164: +27810000001)

---

## 📞 Customer Phone Number Format

**Required Format:** E.164 International Format
- ✅ `+27810000001` (South Africa)
- ✅ `+1234567890` (International)
- ❌ `0810000001` (Local format - won't work)
- ❌ `27810000001` (Missing +)

**In Database:**
All customer phone numbers in the `User` table should be in E.164 format for WhatsApp to work.

---

## 💡 Pro Tips

1. **Development Setup:**
   - Use ngrok for local testing
   - Restart ngrok? Update webhook URL in Meta
   - Keep `.env` credentials secure

2. **Production Setup:**
   - Use permanent HTTPS domain
   - Set up monitoring/alerting for webhook failures
   - Keep backup of message templates

3. **Message Limits:**
   - Pre-approved templates: No message limits
   - Free-form messages: Only within 24-hour window (customers replying)
   - Template messages: Unlimited

4. **Rate Limiting:**
   - Meta allows ~60 messages per second per account
   - LaundryFlow typical load: 1-5 messages per minute (easily within limits)

---

## 🎯 Next Phase: Advanced Features

Once basic WhatsApp is stable, consider adding:

1. **Incoming Message Handling**
   - Customers reply to confirm/reschedule

2. **Interactive Messages**
   - Buttons: "Confirm Pickup", "Reschedule"
   - Lists: Menu selections

3. **Media Sharing**
   - Send receipt images
   - Share delivery photos

4. **WhatsApp Business Analytics**
   - Track delivery rates
   - Monitor response times

---

## 📚 References

- **Meta WhatsApp API Docs:** https://developers.facebook.com/docs/whatsapp/cloud-api/
- **Message Templates:** https://www.facebook.com/business/help/2197460083280184
- **Webhook Events:** https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks/components
- **Pricing:** WhatsApp messages through Business Account are free for templates

---

## Contact & Support

For issues or questions:
- Check WhatsApp logs in backend logs
- Verify templates are in "Approved" status
- Ensure `.env` credentials are correct
- Test webhook at: GET `/api/whatsapp/webhook` with verify token

---

**Generated:** March 14, 2026  
**System:** LaundryFlow SA MVP  
**Status:** Ready for Testing ✅
