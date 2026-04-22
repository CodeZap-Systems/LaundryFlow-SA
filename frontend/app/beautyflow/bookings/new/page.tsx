"use client";

export const dynamic = "force-dynamic";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Calendar, Clock } from "lucide-react";

interface BeautyService {
  id: string;
  name: string;
  serviceType: string;
  description?: string;
  basePrice: number;
  estimatedTime: number;
}

interface Stylist {
  id: string;
  user: {
    name: string;
    phone: string;
  };
  rating: number;
  isAvailable: boolean;
}

function NewBookingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const stylistId = searchParams.get("stylistId");

  const [services, setServices] = useState<BeautyService[]>([]);
  const [stylist, setStylist] = useState<Stylist | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    stylistId: stylistId || "",
    serviceId: "",
    bookingDate: "",
    bookingTime: "10:00",
    notes: "",
  });

  const [calculatedPrice, setCalculatedPrice] = useState(0);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.push("/login");
      return;
    }

    fetchServices();
    if (stylistId) {
      fetchStylist();
    }
  }, []);

  useEffect(() => {
    // Calculate price based on selected service
    const selected = services.find((s) => s.id === formData.serviceId);
    if (selected) {
      setCalculatedPrice(selected.basePrice);
    } else {
      setCalculatedPrice(0);
    }
  }, [formData.serviceId, services]);

  const fetchServices = async () => {
    try {
      const token = localStorage.getItem("token");
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api";
      const response = await fetch(`${apiBase}/beautyflow/services`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch services");
      }

      const data = await response.json();
      setServices(data.data || []);
    } catch (err) {
      console.error("Failed to load services:", err);
    }
  };

  const fetchStylist = async () => {
    try {
      const token = localStorage.getItem("token");
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api";
      const response = await fetch(
        `${apiBase}/beautyflow/stylists/${stylistId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Stylist not found");
      }

      const data = await response.json();
      setStylist(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load stylist");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.stylistId ||
      !formData.serviceId ||
      !formData.bookingDate ||
      !formData.bookingTime
    ) {
      setError("Please fill in all required fields");
      return;
    }

    try {
      setSubmitting(true);
      const token = localStorage.getItem("token");
      const selectedService = services.find((s) => s.id === formData.serviceId);
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api";

      const response = await fetch(`${apiBase}/beautyflow/appointments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          stylistId: formData.stylistId,
          serviceId: formData.serviceId,
          bookingDate: formData.bookingDate,
          bookingTime: formData.bookingTime,
          notes: formData.notes,
          depositAmount: selectedService ? selectedService.basePrice * 0.5 : 0,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create booking");
      }

      const data = await response.json();
      router.push(
        `/beautyflow/bookings/${data.appointment?.id || data.data?.id}?success=true`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create booking");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && stylistId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50 p-6">
        <div className="max-w-2xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-6"
          >
            <ArrowLeft className="mr-2 w-4 h-4" />
            Back
          </Button>
          <Card>
            <CardContent className="pt-12 pb-12">
              <div className="animate-spin w-8 h-8 border-4 border-rose-200 border-t-rose-600 rounded-full mx-auto" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Back Button */}
        <Button variant="ghost" onClick={() => router.back()} className="mb-6">
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back
        </Button>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Book Your Appointment
          </h1>
          <p className="text-gray-600">
            {stylist
              ? `Booking with ${stylist.user.name}`
              : "Select a stylist and service to get started"}
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <Card className="mb-6 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-700">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Booking Form */}
        <Card>
          <CardContent className="pt-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Stylist Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Stylist *
                </label>
                {stylist ? (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {stylist.user.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        ⭐ {stylist.rating.toFixed(1)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFormData((prev) => ({ ...prev, stylistId: "" }));
                        setStylist(null);
                      }}
                    >
                      Change
                    </Button>
                  </div>
                ) : (
                  <Link href="/beautyflow/stylists">
                    <Button type="button" variant="outline" className="w-full">
                      Select a Stylist
                    </Button>
                  </Link>
                )}
              </div>

              {/* Service Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Service *
                </label>
                <Select
                  value={formData.serviceId}
                  onValueChange={(value) =>
                    handleSelectChange("serviceId", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a service" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.name} - {service.basePrice} ZAR (
                        {service.estimatedTime} min)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formData.serviceId && (
                  <p className="mt-2 text-sm text-gray-600">
                    {
                      services.find((s) => s.id === formData.serviceId)
                        ?.description
                    }
                  </p>
                )}
              </div>

              {/* Booking Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Calendar className="w-4 h-4 inline mr-2" />
                  Booking Date *
                </label>
                <Input
                  type="date"
                  name="bookingDate"
                  value={formData.bookingDate}
                  onChange={handleInputChange}
                  min={new Date().toISOString().split("T")[0]}
                  required
                />
              </div>

              {/* Booking Time */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Clock className="w-4 h-4 inline mr-2" />
                  Booking Time *
                </label>
                <Input
                  type="time"
                  name="bookingTime"
                  value={formData.bookingTime}
                  onChange={handleInputChange}
                  required
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Special Requests
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Any special requests or notes for your stylist?"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent resize-none"
                  rows={4}
                />
              </div>

              {/* Price Summary */}
              {calculatedPrice > 0 && (
                <Card className="bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200">
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Service Price:</span>
                        <span className="font-semibold text-gray-900">
                          {calculatedPrice} ZAR
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Deposit (50%):</span>
                        <span className="font-semibold text-gray-900">
                          {(calculatedPrice * 0.5).toFixed(0)} ZAR
                        </span>
                      </div>
                      <div className="border-t pt-2 flex justify-between">
                        <span className="font-semibold text-gray-900">
                          Total Amount:
                        </span>
                        <span className="text-lg font-bold text-rose-600">
                          {calculatedPrice} ZAR
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-3">
                        💡 You'll pay the 50% deposit now, and the remaining
                        balance on the day of service.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={
                  submitting || !formData.stylistId || !formData.serviceId
                }
                className="w-full bg-rose-600 hover:bg-rose-700 py-6 text-lg font-semibold"
              >
                {submitting ? "Booking..." : "Confirm Booking"}
              </Button>

              {/* T&C */}
              <p className="text-xs text-gray-600 text-center">
                By booking, you agree to our terms and conditions. Cancellations
                must be made 24 hours in advance.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function NewBookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-700">
          Loading booking form...
        </div>
      }
    >
      <NewBookingContent />
    </Suspense>
  );
}
