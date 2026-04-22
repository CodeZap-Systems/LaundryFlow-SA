// BeautyFlow Appointment Reminder Service (MVP)
import prisma from "../client/prisma";
import notificationService from "./notificationService";

export async function sendUpcomingAppointmentReminders() {
  const now = new Date();
  const soon = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour from now
  const appointments = await prisma.booking.findMany({
    where: {
      status: "CONFIRMED",
      bookingDate: { gte: now, lt: soon },
    },
    include: { customer: true, stylist: true },
  });
  for (const appt of appointments) {
    if (appt.customer.phone) {
      await notificationService.sendSMS(
        appt.customer.phone,
        `Reminder: Your beauty appointment is at ${appt.bookingDate.toLocaleDateString()} ${appt.bookingTime}`,
      );
    }
  }
  return appointments.length;
}
