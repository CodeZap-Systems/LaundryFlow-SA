/* eslint-disable @typescript-eslint/no-var-requires */

const twilioSid = process.env.TWILIO_ACCOUNT_SID;
const twilioToken = process.env.TWILIO_AUTH_TOKEN;
const twilioFrom = process.env.TWILIO_WHATSAPP_FROM;
const sendGridApiKey = process.env.SENDGRID_API_KEY;
const fromEmail = process.env.FROM_EMAIL;
const fromName = process.env.FROM_NAME || "SigaDoc by CodeZap";

let twilioClient: any = null;
if (twilioSid && twilioToken) {
  try {
    const twilio = require("twilio");
    twilioClient = twilio(twilioSid, twilioToken);
  } catch (error) {
    console.warn("[Notification] Twilio SDK not available, using log fallback");
  }
}

let sgMail: any = null;
if (sendGridApiKey) {
  try {
    sgMail = require("@sendgrid/mail");
    sgMail.setApiKey(sendGridApiKey);
  } catch (error) {
    console.warn(
      "[Notification] SendGrid SDK not available, using log fallback",
    );
  }
}

const notificationService = {
  async sendSMS(phone: string, message: string) {
    console.log(`[SMS] To: ${phone} | Message: ${message}`);
    return true;
  },

  async sendWhatsApp(phone: string, message: string) {
    if (twilioClient && twilioFrom) {
      await twilioClient.messages.create({
        from: twilioFrom,
        to: `whatsapp:${phone}`,
        body: message,
      });
      return true;
    }

    console.log(`[WhatsApp:mock] To: ${phone} | Message: ${message}`);
    return true;
  },

  async sendEmail(email: string, subject: string, html: string) {
    if (sgMail && fromEmail) {
      await sgMail.send({
        to: email,
        from: {
          email: fromEmail,
          name: fromName,
        },
        subject,
        html,
      });
      return true;
    }

    console.log(`[Email:mock] To: ${email} | Subject: ${subject}`);
    console.log(`[Email Body] ${html}`);
    return true;
  },
};

export default notificationService;
