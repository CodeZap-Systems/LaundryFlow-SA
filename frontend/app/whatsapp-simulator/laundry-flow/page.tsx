"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function WhatsAppSimulatorLaundryFlow() {
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    setLoading(true);
    setResponse(null);
    // Simulate WhatsApp booking flow (mocked for E2E test)
    setTimeout(() => {
      setResponse(
        "Booking received! Your laundry order is being processed. Order ID: ZL-28491",
      );
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-green-50 to-white">
      <h1 className="text-2xl font-bold text-green-800 mb-4">
        WhatsApp Simulator: LaundryFlow
      </h1>
      <div className="bg-white p-6 rounded-lg shadow-md w-full max-w-md flex flex-col gap-4">
        <textarea
          className="border rounded px-3 py-2 w-full"
          rows={3}
          placeholder="Type your booking message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <Button
          onClick={handleSend}
          disabled={loading || !message}
          className="w-full bg-green-600 hover:bg-green-700"
        >
          {loading ? "Sending..." : "Send"}
        </Button>
        {response && (
          <div className="text-green-700 font-semibold mt-2">{response}</div>
        )}
      </div>
    </div>
  );
}
