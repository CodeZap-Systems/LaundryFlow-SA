"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Cron job to send BeautyFlow appointment reminders
const beautyReminderService_1 = require("../services/beautyReminderService");
async function run() {
    try {
        const count = await (0, beautyReminderService_1.sendUpcomingAppointmentReminders)();
        console.log(`[BeautyReminders] Sent ${count} reminders.`);
    }
    catch (err) {
        console.error('[BeautyReminders] Error:', err);
    }
}
run();
//# sourceMappingURL=beautyReminders.js.map