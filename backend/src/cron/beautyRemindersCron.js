"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Node-cron scheduled job for BeautyFlow appointment reminders
const node_cron_1 = __importDefault(require("node-cron"));
const beautyReminderService_1 = require("../services/beautyReminderService");
node_cron_1.default.schedule("0 * * * *", async () => {
    try {
        const count = await (0, beautyReminderService_1.sendUpcomingAppointmentReminders)();
        console.log(`[BeautyReminders] Sent ${count} reminders.`);
    }
    catch (err) {
        console.error("[BeautyReminders] Error:", err);
    }
});
console.log("[BeautyReminders] Cron job scheduled: every hour on the hour.");
//# sourceMappingURL=beautyRemindersCron.js.map