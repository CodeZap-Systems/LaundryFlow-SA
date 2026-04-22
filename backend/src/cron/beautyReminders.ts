// Cron job to send BeautyFlow appointment reminders
import { sendUpcomingAppointmentReminders } from '../services/beautyReminderService';

async function run() {
  try {
    const count = await sendUpcomingAppointmentReminders();
    console.log(`[BeautyReminders] Sent ${count} reminders.`);
  } catch (err) {
    console.error('[BeautyReminders] Error:', err);
  }
}

run();
