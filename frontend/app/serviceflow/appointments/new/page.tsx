"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Calendar, MapPin } from "lucide-react";

interface ServiceCategory {
  id: string;
  name: string;
  basePrice?: number;
  estimatedTime: number;
}

interface ServiceProvider {
  id: string;
  user: {
    name: string;
    phone: string;
  };
  rating: number;
  isAvailable: boolean;
  hourlyRate: number;
}

export default function NewAppointmentPage() {
  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
  const router = useRouter();
  const [searchParams, setSearchParams] = useState<URLSearchParams | null>(
    null,
  );

  useEffect(() => {
    setSearchParams(new URLSearchParams(window.location.search));
  }, []);

  const providerId = searchParams?.get("providerId");

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [provider, setProvider] = useState<ServiceProvider | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    providerId: providerId || "",
    categoryId: "",
    appointmentDate: "",
    appointmentTime: "10:00",
    location: "",
    description: "",
  });

  const [estimatedCost, setEstimatedCost] = useState(0);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.push("/login");
      return;
    }

    fetchCategories();
    if (providerId) {
      fetchProvider();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Calculate cost based on provider rate
    if (provider && formData.providerId) {
      setEstimatedCost(provider.hourlyRate);
    } else {
      setEstimatedCost(0);
    }
  }, [provider, formData.providerId]);

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/api/serviceflow/categories`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch categories");
      }

      const data = await response.json();
      setCategories(data.data || []);
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  };

  const fetchProvider = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/api/serviceflow/providers/${providerId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Provider not found");
      }

      const data = await response.json();
      setProvider(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load provider");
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
      !formData.providerId ||
      !formData.categoryId ||
      !formData.appointmentDate ||
      !formData.location
    ) {
      setError("Please fill in all required fields");
      return;
    }

    try {
      setSubmitting(true);
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/api/serviceflow/appointments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            providerId: formData.providerId,
            categoryId: formData.categoryId,
            appointmentDate: formData.appointmentDate,
            appointmentTime: formData.appointmentTime,
            location: formData.location,
            description: formData.description,
            estimatedCost,
          }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create appointment");
      }

      const data = await response.json();
      router.push(`/serviceflow/appointments/${data.data.id}?success=true`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create appointment",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && providerId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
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
              <div className="animate-spin w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full mx-auto" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Back Button */}
        <Button variant="ghost" onClick={() => router.back()} className="mb-6">
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back
        </Button>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Book a Service
          </h1>
          <p className="text-gray-600">
            {provider
              ? `Service with ${provider.user.name}`
              : "Select a provider and service to get started"}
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
              {/* Provider Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Service Provider *
                </label>
                {provider ? (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {provider.user.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        ⭐ {provider.rating.toFixed(1)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFormData((prev) => ({ ...prev, providerId: "" }));
                        setProvider(null);
                      }}
                    >
                      Change
                    </Button>
                  </div>
                ) : (
                  <Link href="/serviceflow/providers">
                    <Button type="button" variant="outline" className="w-full">
                      Select a Provider
                    </Button>
                  </Link>
                )}
              </div>

              {/* Service Category Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Service Category *
                </label>
                <Select
                  value={formData.categoryId}
                  onValueChange={(value) =>
                    handleSelectChange("categoryId", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a service category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name} ({category.estimatedTime} min)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Appointment Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Calendar className="w-4 h-4 inline mr-2" />
                  Appointment Date *
                </label>
                <Input
                  type="date"
                  name="appointmentDate"
                  value={formData.appointmentDate}
                  onChange={handleInputChange}
                  min={new Date().toISOString().split("T")[0]}
                  required
                />
              </div>

              {/* Appointment Time */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Appointment Time *
                </label>
                <Input
                  type="time"
                  name="appointmentTime"
                  value={formData.appointmentTime}
                  onChange={handleInputChange}
                  required
                />
              </div>

              {/* Location */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <MapPin className="w-4 h-4 inline mr-2" />
                  Service Location *
                </label>
                <Input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="e.g., 123 Main Street, Apartment 5B"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Service Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Describe what you need help with..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={4}
                />
              </div>

              {/* Cost Summary */}
              {estimatedCost > 0 && (
                <Card className="bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200">
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Hourly Rate:</span>
                        <span className="font-semibold text-gray-900">
                          {estimatedCost} ZAR/hr
                        </span>
                      </div>
                      <div className="border-t pt-2 flex justify-between">
                        <span className="font-semibold text-gray-900">
                          Estimated Cost:
                        </span>
                        <span className="text-lg font-bold text-blue-600">
                          {estimatedCost} ZAR
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-3">
                        💡 Final cost may vary based on actual service time and
                        complexity.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={
                  submitting || !formData.providerId || !formData.categoryId
                }
                className="w-full bg-blue-600 hover:bg-blue-700 py-6 text-lg font-semibold"
              >
                {submitting ? "Booking..." : "Confirm Appointment"}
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
