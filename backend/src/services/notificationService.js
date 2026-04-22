"use strict";
// Simple notification service for SMS (stub for MVP)
Object.defineProperty(exports, "__esModule", { value: true });
const notificationService = {
  async sendSMS(phone, message) {
    // TODO: Integrate with real SMS provider (e.g., Twilio)
    console.log(`[SMS] To: ${phone} | Message: ${message}`);
    return true;
  },
  async sendWhatsApp(phone, message) {
    console.log(`[WhatsApp] To: ${phone} | Message: ${message}`);
    return true;
  },
  async sendEmail(email, subject, html) {
    console.log(`[Email] To: ${email} | Subject: ${subject}`);
    console.log(`[Email Body] ${html}`);
    return true;
  },
};
exports.default = notificationService;
//# sourceMappingURL=notificationService.js.map
