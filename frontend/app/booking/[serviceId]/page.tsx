"use client";
// LaundryFlow - Service Details Booking Page (MVP)
import React from "react";
import { useParams } from "next/navigation";

export default function ServiceBookingPage() {
  const params = useParams();
  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8">
      <h1 className="text-2xl font-bold mb-4">Book: {params.serviceId}</h1>
      <p className="mb-6">
        Continue your booking for this service via WhatsApp.
      </p>
      <a
        href={`https://wa.me/27820000000?text=Hi%2C%20I%20want%20to%20book%20the%20${params.serviceId}%20service!`}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-green-500 hover:bg-green-600 text-white font-semibold py-2 px-4 rounded shadow"
      >
        Book on WhatsApp
      </a>
    </main>
  );
}
