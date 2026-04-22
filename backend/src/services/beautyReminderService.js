"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendUpcomingAppointmentReminders = sendUpcomingAppointmentReminders;
// BeautyFlow Appointment Reminder Service (MVP)
const prisma_1 = __importDefault(require("../client/prisma"));
const notificationService_1 = __importDefault(require("./notificationService"));
async function sendUpcomingAppointmentReminders() {
    const now = new Date();
    const soon = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour from now
    const appointments = await prisma_1.default.booking.findMany({
        where: {
            status: "CONFIRMED",
            startTime: { gte: now, lt: soon },
            reminderSent: false,
        },
        include: { customer: true, stylist: true },
    });
    for (const appt of appointments) {
        if (appt.customer?.phone) {
            await notificationService_1.default.sendSMS(appt.customer.phone, `Reminder: Your beauty appointment is at ${appt.startTime.toLocaleString()}`);
        }
        await prisma_1.default.booking.update({
            where: { id: appt.id },
            data: { reminderSent: true },
        });
    }
    return appointments.length;
}
//# sourceMappingURL=beautyReminderService.js.map