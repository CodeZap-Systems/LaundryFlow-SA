"use client";

import React, { useState, useEffect } from "react";
import StylistCalendar from "@/components/StylistCalendar";

interface Stylist {
  id: string;
  name: string;
  specialization: string;
  rating?: number;
  image?: string;
}

interface BeautyService {
  id: string;
  name: string;
  description?: string;
  estimatedTime: number;
  basePrice: number;
  serviceType: string;
}

export default function BeautyBookingPage() {
  const [step, setStep] = useState<
    "service" | "stylist" | "datetime" | "confirm"
  >("service");
  const [services, setServices] = useState<BeautyService[]>([]);
  const [stylists, setStylists] = useState<Stylist[]>([]);
  const [selectedService, setSelectedService] = useState<BeautyService | null>(
    null,
  );
  const [selectedStylist, setSelectedStylist] = useState<Stylist | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [customNotes, setCustomNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Step 1: Load services
  useEffect(() => {
    const loadServices = async () => {
      try {
        const response = await fetch("/api/beautyflow/services");
        if (!response.ok) throw new Error("Failed to load services");
        const data = await response.json();
        setServices((data.data as any) || data.services || data || []);
      } catch (err: any) {
        setError(err.message);
      }
    };

    loadServices();
  }, []);

  // Step 2: Load stylists when service is selected
  useEffect(() => {
    if (!selectedService) return;

    const loadStylists = async () => {
      try {
        const response = await fetch(
          `/api/beautyflow/stylists?serviceType=${encodeURIComponent(selectedService.serviceType)}`,
        );
        if (!response.ok) throw new Error("Failed to load stylists");
        const data = await response.json();
        setStylists((data.data as any) || data.stylists || data || []);
      } catch (err: any) {
        setError(err.message);
      }
    };

    loadStylists();
  }, [selectedService]);

  const handleServiceSelect = (service: BeautyService) => {
    setSelectedService(service);
    setStep("stylist");
    setError("");
  };

  const handleStylistSelect = (stylist: Stylist) => {
    setSelectedStylist(stylist);
    setSelectedDate(new Date());
    setSelectedTime("");
    setStep("datetime");
    setError("");
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
    setStep("confirm");
  };

  const handleBooking = async () => {
    if (!selectedService || !selectedStylist || !selectedTime) {
      setError("Please complete all selections");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const appointmentDateTime = new Date(selectedDate);
      const [hours, minutes] = selectedTime.split(":").map(Number);
      appointmentDateTime.setHours(hours, minutes, 0, 0);

      const token = localStorage.getItem("token");
      const response = await fetch("/api/beautyflow/appointments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          serviceId: selectedService.id,
          stylistId: selectedStylist.id,
          appointmentDate: appointmentDateTime.toISOString(),
          appointmentTime: selectedTime,
          duration: selectedService.estimatedTime,
          notes: customNotes,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Booking failed");
      }

      setSuccess(true);
      // Reset form after success
      setTimeout(() => {
        setStep("service");
        setSelectedService(null);
        setSelectedStylist(null);
        setSelectedTime("");
        setCustomNotes("");
        setSuccess(false);
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step === "stylist") setStep("service");
    else if (step === "datetime") setStep("stylist");
    else if (step === "confirm") setStep("datetime");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-lg p-6">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              Book Your Beauty Service
            </h1>
            <p className="text-gray-600">
              Step{" "}
              {step === "service"
                ? 1
                : step === "stylist"
                  ? 2
                  : step === "datetime"
                    ? 3
                    : 4}{" "}
              of 4
            </p>
            <div className="flex gap-2 mt-4">
              {["service", "stylist", "datetime", "confirm"].map((s) => (
                <div
                  key={s}
                  className={`h-2 flex-1 rounded transition-colors ${
                    (
                      {
                        service: 0,
                        stylist: 1,
                        datetime: 2,
                        confirm: 3,
                      } as Record<string, number>
                    )[s] <=
                    (
                      {
                        service: 0,
                        stylist: 1,
                        datetime: 2,
                        confirm: 3,
                      } as Record<string, number>
                    )[step]
                      ? "bg-purple-600"
                      : "bg-gray-200"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          {/* Success message */}
          {success && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg">
              ✓ Booking confirmed! Check your email for details.
            </div>
          )}

          {/* Step 1: Service Selection */}
          {step === "service" && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-800">
                Select a Service
              </h2>
              <div className="grid grid-cols-1 gap-3">
                {services.map((service) => (
                  <button
                    key={service.id}
                    onClick={() => handleServiceSelect(service)}
                    className="p-4 border-2 border-gray-200 rounded-lg hover:border-purple-600 hover:bg-purple-50 transition-colors text-left"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-gray-800">
                          {service.name}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {service.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-purple-600">
                          ZWL {service.basePrice}
                        </p>
                        <p className="text-xs text-gray-500">
                          {service.estimatedTime} min
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Stylist Selection */}
          {step === "stylist" && selectedService && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-800">
                Select a Stylist
              </h2>
              <p className="text-gray-600">Booking {selectedService.name}</p>
              <div className="grid grid-cols-1 gap-3">
                {stylists.map((stylist) => (
                  <button
                    key={stylist.id}
                    onClick={() => handleStylistSelect(stylist)}
                    className="p-4 border-2 border-gray-200 rounded-lg hover:border-purple-600 hover:bg-purple-50 transition-colors text-left"
                  >
                    <div className="flex items-center gap-4">
                      {stylist.image && (
                        <img
                          src={stylist.image}
                          alt={stylist.name}
                          className="w-16 h-16 rounded-full object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-800">
                          {stylist.name}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {stylist.specialization}
                        </p>
                        {stylist.rating && (
                          <p className="text-sm text-amber-500">
                            ★ {stylist.rating.toFixed(1)} (verified)
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Date & Time Selection */}
          {step === "datetime" && selectedService && selectedStylist && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-800">
                Select Date & Time
              </h2>
              <p className="text-gray-600">
                {selectedStylist.name} - {selectedService.name}
              </p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Preferred Date
                </label>
                <input
                  type="date"
                  value={selectedDate.toISOString().split("T")[0]}
                  onChange={(e) => setSelectedDate(new Date(e.target.value))}
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                />
              </div>

              <StylistCalendar
                stylistId={selectedStylist.id}
                selectedDate={selectedDate}
                onSelectSlot={handleTimeSelect}
              />
            </div>
          )}

          {/* Step 4: Confirm Booking */}
          {step === "confirm" && selectedService && selectedStylist && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-800">
                Confirm Booking
              </h2>

              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Service</span>
                  <span className="font-semibold">{selectedService.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Stylist</span>
                  <span className="font-semibold">{selectedStylist.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Date</span>
                  <span className="font-semibold">
                    {selectedDate.toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Time</span>
                  <span className="font-semibold">{selectedTime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Duration</span>
                  <span className="font-semibold">
                    {selectedService.estimatedTime} minutes
                  </span>
                </div>
                <div className="border-t pt-3 flex justify-between">
                  <span className="text-lg font-semibold">Total Price</span>
                  <span className="text-2xl font-bold text-purple-600">
                    ZWL {selectedService.basePrice}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes (Optional)
                </label>
                <textarea
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="Tell the stylist about your preferences..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  rows={3}
                />
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-8 flex gap-4">
            {step !== "service" && (
              <button
                onClick={handleBack}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50"
              >
                Back
              </button>
            )}
            {step !== "confirm" ? (
              <button
                disabled={
                  (step === "service" && !selectedService) ||
                  (step === "stylist" && !selectedStylist) ||
                  (step === "datetime" && !selectedTime)
                }
                className="flex-1 px-4 py-2 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                Continue
              </button>
            ) : (
              <button
                onClick={handleBooking}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {loading ? "Booking..." : "Confirm Booking"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
