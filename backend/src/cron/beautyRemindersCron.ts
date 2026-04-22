// Node-cron scheduled job for BeautyFlow appointment reminders
import cron from "node-cron";
import { sendUpcomingAppointmentReminders } from "../services/beautyReminderService";

cron.schedule("0 * * * *", async () => {
  try {
    const count = await sendUpcomingAppointmentReminders();
    console.log(`[BeautyReminders] Sent ${count} reminders.`);
  } catch (err) {
    console.error("[BeautyReminders] Error:", err);
  }
});

console.log("[BeautyReminders] Cron job scheduled: every hour on the hour.");
