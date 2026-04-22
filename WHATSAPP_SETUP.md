# 📱 WhatsApp Integration Setup Guide

**Date:** March 14, 2026  
**Status:** Ready for Configuration  
**Port:** 3004

---

## ✅ Your Credentials Saved

| Item | Value |
|------|-------|
| **Phone Number ID** | `1100193856500220` |
| **Business Account ID** | `1750889252555262` |
| **Access Token** | ✅ Securely stored in `.env` |
| **Webhook Verify Token** | `laundryflow_whatsapp_webhook_d7f9k2m1p4x8n5q3` |
| **Test Phone Numbers** | `+27784063611`, `+27651281350` |
| **Server Port** | `3004` |

---

## 🚀 Step 1: Install ngrok (for local testing)

### Windows PowerShell:
```powershell
# Using Chocolatey (if installed)
choco install ngrok

# Or download from: https://ngrok.com/download
# Extract and add to PATH, or use directly
```

### Verify Installation:
```powershell
ngrok --version
```

---

## 🌐 Step 2: Start Your LaundryFlow Backend

Open **PowerShell** and run:
```powershell
cd c:\Users\HOME\LaundryFlow-SA\backend
npm start
# Or: node src/server.js
```

You should see:
```
✅ Backend server running on port 3004
Environment: development
```

---

## 🔗 Step 3: Start ngrok (in a NEW PowerShell tab)

```powershell
ngrok http 3004
```

You'll see output like:
```
ngrok by @inconshreveable                (Ctrl+C to quit)

Session Status                online
Account                       [your account]
Version                        3.x.x
Region                        us (United States)
Latency                        45ms
Web Interface                  http://127.0.0.1:4040

Forwarding                    https://abc123xyz456.ngrok.io -> http://localhost:3004

Connections                   ttl    opn   dl  rx/tx
                              0      0     0   0B/0B
```

**Copy the HTTPS URL:** `https://abc123xyz456.ngrok.io`

---

## 📋 Step 4: Configure Webhook in Meta

1. Go to: [Meta Business Manager](https://business.facebook.com)
2. Navigate to: **WhatsApp Business Account → API Setup**
3. Click **Edit** on "Webhook URL"
4. Enter:
   - **Callback URL:** `https://YOUR_NGROK_URL/api/whatsapp/webhook`
     - Replace `YOUR_NGROK_URL` with your ngrok URL
     - Example: `https://abc123xyz456.ngrok.io/api/whatsapp/webhook`
   - **Verify Token:** `laundryflow_whatsapp_webhook_d7f9k2m1p4x8n5q3`
5. Click **Verify and Save**

---

## ✅ Step 5: Test the Connection

### Backend Health Check:
```powershell
curl http://localhost:3004/api/whatsapp/health
```

Expected response:
```json
{
  "status": "ok",
  "whatsappConfigured": true,
  "phoneNumberId": "1100193856500220",
  "message": "WhatsApp integration is ready"
}
```

### Test Message Send:
```powershell
$body = @{
    phoneNumber = "+27784063611"
    message = "Hello from LaundryFlow WhatsApp Integration!"
} | ConvertTo-Json

curl -Method POST `
  -Uri "http://localhost:3004/api/whatsapp/send-text" `
  -Headers @{"Content-Type"="application/json"} `
  -Body $body
```

Expected response:
```json
{
  "success": true,
  "message": "Text message queued",
  "data": {
    "messaging_product": "whatsapp",
    "to": "27784063611",
    "type": "text"
  }
}
```

---

## 📲 Step 6: Create WhatsApp Message Templates (Production)

For production, you need pre-approved templates. Go to:
1. **Meta Business Manager → WhatsApp → Message Templates**
2. Create these templates:

### Template 1: Order Picked Up
```
Template Name: order_picked_up
Language: English
Content:
Hello {{1}},

Your order #{{2}} has been picked up! 
Estimated delivery: {{3}}

Thank you for choosing LaundryFlow!
- LaundryFlow Team
```

### Template 2: Order Ready
```
Template Name: order_ready
Language: English
Content:
Hello {{1}},

Your laundry is ready! ✅
Order #{{2}} is available for pickup at {{3}}.

Thank you!
- LaundryFlow Team
```

### Template 3: Order Completed
```
Template Name: order_completed
Language: English
Content:
Hello {{1}},

Your order #{{2}} has been completed! 🎉
You earned {{3}} loyalty points.

Total spent: R {{4}}

Thank you for your business!
- LaundryFlow Team
```

---

## 🔧 Testing Templates (Once Approved)

After Meta approves templates (usually 24-48 hours), test:

```powershell
$body = @{
    phoneNumber = "+27784063611"
    templateName = "order_picked_up"
    parameters = @("John", "ORD-12345", "Tomorrow 10:00 AM")
} | ConvertTo-Json

curl -Method POST `
  -Uri "http://localhost:3004/api/whatsapp/send-template" `
  -Headers @{"Content-Type"="application/json"; "Authorization"="Bearer YOUR_TOKEN"} `
  -Body $body
```

---

## 🔄 Integration with Order Flow

When an order status changes to `PICKED_UP`, `READY`, or `COMPLETED`, the system automatically sends a WhatsApp message to the customer.

### Example: Update Order Status
```powershell
$orderUpdate = @{
    status = "PICKED_UP"
} | ConvertTo-Json

curl -Method PUT `
  -Uri "http://localhost:3004/api/orders/ORDER_ID" `
  -Headers @{"Content-Type"="application/json"; "Authorization"="Bearer YOUR_TOKEN"} `
  -Body $orderUpdate
```

The customer at `+27784063611` will automatically receive:
> "Your order #ORDER_ID has been picked up! Estimated delivery: Tomorrow 10:00 AM"

---

## 🔌 Webhook Events (Incoming Messages)

When customers reply via WhatsApp, Meta sends webhooks to:
```
POST https://YOUR_NGROK_URL/api/whatsapp/webhook
```

The system logs all incoming messages. View logs:
```powershell
# Check PowerShell console output from your backend
# Look for: "📨 Incoming WhatsApp message from..."
```

---

## 📊 Available Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/whatsapp/health` | GET | Check WhatsApp service status |
| `/api/whatsapp/send-text` | POST | Send free-form text message |
| `/api/whatsapp/send-template` | POST | Send pre-approved template |
| `/api/whatsapp/webhook` | GET/POST | Receive messages from Meta |

---

## ⚠️ Important Notes

### 24-Hour Messaging Window
- **Template messages:** Can be sent anytime (no restrictions)
- **Free-form text messages:** Only within 24 hours of customer's last message
- For order notifications: Use pre-approved templates ✅

### ngrok Limitations
- ngrok URL **changes every time** you restart ngrok
- You'll need to update Meta's webhook URL after each restart
- For production: Use a stable HTTPS URL on your server

### Production Deployment
When deploying to production (e.g., Render, AWS):
1. Update `.env` with production domain:
   ```
   WHATSAPP_WEBHOOK_URL=https://yourdomain.com/api/whatsapp/webhook
   ```
2. Update Meta webhook URL to your production domain
3. ngrok is no longer needed

---

## 🆘 Troubleshooting

### "Missing credentials" Warning
- Check `.env` file exists in `/backend`
- Verify `WHATSAPP_ACCESS_TOKEN` is set
- Check `WHATSAPP_PHONE_NUMBER_ID` is correct

### Webhook Verification Failed
- Check **Verify Token** matches: `laundryflow_whatsapp_webhook_d7f9k2m1p4x8n5q3`
- Ensure ngrok is running and URL is correct
- Check firewall/antivirus blocking port 3004

### Messages Not Sending
- Verify phone numbers in international format: `+27...`
- Check access token hasn't expired (Meta tokens expire after 60 days)
- Enable **Message Template Quality Rating** on Meta dashboard

### No Webhook Events Received
- Confirm webhook URL is accessible from ngrok
- Check Meta dashboard → Webhook Status
- Monitor PowerShell console for errors

---

## 📞 Quick Reference - Your Numbers

```
Primary Test:     +27784063611
Secondary Test:   +27651281350
Webhook Token:    laundryflow_whatsapp_webhook_d7f9k2m1p4x8n5q3
Server Port:      3004
```

---

**Ready to go! Start with Step 1 and let me know when webhooks are verified!** 🚀
