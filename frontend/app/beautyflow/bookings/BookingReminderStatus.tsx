// Booking Reminder Status for BeautyFlow
import React from "react";

interface BookingReminderStatusProps {
  reminderSent: boolean;
}

export default function BookingReminderStatus({
  reminderSent,
}: BookingReminderStatusProps) {
  return (
    <span className={reminderSent ? "text-green-600" : "text-yellow-600"}>
      {reminderSent ? "Reminder Sent" : "No Reminder"}
    </span>
  );
}
