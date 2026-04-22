"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  User,
  Wrench,
  Star,
  CreditCard,
  AlertCircle,
} from "lucide-react";

interface ReviewData {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  reviewer: {
    name: string;
  };
}

interface ServiceAppointment {
  id: string;
  customerId: string;
  providerId: string;
  categoryId: string;
  appointmentDate: string;
  appointmentTime: string;
  status: string;
  location: string;
  estimatedCost: number;
  actualCost?: number;
  isPaid: boolean;
  paidAt?: string;
  description?: string;
  createdAt: string;
  provider: {
    id: string;
    hourlyRate: number;
    yearsExperience: number;
    user: {
      id: string;
      name: string;
      email: string;
    };
  };
  category: {
    id: string;
    name: string;
    estimatedTime: number;
  };
  review?: ReviewData;
}

const statusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  IN_PROGRESS: "bg-purple-100 text-purple-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
  NO_SHOW: "bg-gray-100 text-gray-800",
};

export default function AppointmentDetailPage() {
  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
  const router = useRouter();
  const params = useParams();
  const appointmentId = params.id as string;

  const [appointment, setAppointment] = useState<ServiceAppointment | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewData, setReviewData] = useState({
    rating: 5,
    comment: "",
  });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (!user) {
      router.push("/login");
      return;
    }
    fetchAppointmentDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAppointmentDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/api/serviceflow/appointments/${appointmentId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch appointment details");
      }

      const data = await response.json();
      setAppointment(data.data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load appointment",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();

    if (reviewData.rating < 1 || reviewData.rating > 5) {
      setReviewError("Rating must be between 1 and 5");
      return;
    }

    try {
      setSubmittingReview(true);
      setReviewError("");
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_BASE_URL}/api/serviceflow/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          appointmentId: appointment?.id,
          providerId: appointment?.providerId,
          rating: reviewData.rating,
          comment: reviewData.comment || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to submit review");
      }

      // Refresh appointment to show new review
      await fetchAppointmentDetails();
      setIsReviewing(false);
      setReviewData({ rating: 5, comment: "" });
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : "Failed to submit review",
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Button variant="outline" className="mb-6" disabled>
            <ArrowLeft className="mr-2 w-4 h-4" />
            Back
          </Button>
          <Card className="animate-pulse">
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="h-8 bg-gray-300 rounded w-1/3" />
                <div className="h-24 bg-gray-200 rounded" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error || !appointment) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="outline"
            className="mb-6"
            onClick={() => router.back()}
          >
            <ArrowLeft className="mr-2 w-4 h-4" />
            Back
          </Button>
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-700">{error || "Appointment not found"}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const appointmentDate = new Date(appointment.appointmentDate);
  const isCompleted = appointment.status === "COMPLETED";
  const isPaid = appointment.isPaid;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <div className="max-w-4xl mx-auto">
        <Button
          variant="outline"
          className="mb-6"
          onClick={() => router.back()}
        >
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Appointments
        </Button>

        {/* Main Details Card */}
        <Card className="mb-6">
          <CardHeader className="pb-4 border-b">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3 mb-2">
                  <Wrench className="w-8 h-8 text-blue-600" />
                  {appointment.category.name}
                </h1>
                <p className="text-gray-600">
                  Appointment #{appointment.id.slice(0, 8).toUpperCase()}
                </p>
              </div>
              <Badge
                className={`${statusColors[appointment.status] || ""} text-base px-4 py-2`}
              >
                {appointment.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Left Column: Service Details */}
              <div className="space-y-6">
                {/* Service Provider */}
                <div>
                  <p className="text-sm text-gray-600 mb-2 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Service Provider
                  </p>
                  <h3 className="text-xl font-semibold text-gray-900 mb-1">
                    {appointment.provider.user.name}
                  </h3>
                  <p className="text-gray-600 text-sm mb-2">
                    {appointment.provider.user.email}
                  </p>
                  <p className="text-gray-600 text-sm">
                    {appointment.provider.yearsExperience} years experience •{" "}
                    {appointment.provider.hourlyRate} ZAR/hour
                  </p>
                </div>

                {/* Date & Time */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="text-sm text-gray-600">Date</p>
                      <p className="font-semibold text-gray-900">
                        {appointmentDate.toLocaleDateString("en-ZA", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="text-sm text-gray-600">Time</p>
                      <p className="font-semibold text-gray-900">
                        {appointment.appointmentTime}
                      </p>
                      <p className="text-xs text-gray-500">
                        Estimated duration: {appointment.category.estimatedTime}{" "}
                        minutes
                      </p>
                    </div>
                  </div>
                </div>

                {/* Location */}
                <div>
                  <p className="text-sm text-gray-600 mb-2 flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Service Location
                  </p>
                  <p className="font-semibold text-gray-900">
                    {appointment.location}
                  </p>
                </div>

                {/* Description */}
                {appointment.description && (
                  <div>
                    <p className="text-sm text-gray-600 mb-2">
                      Additional Details
                    </p>
                    <p className="text-gray-900 bg-gray-50 p-3 rounded border border-gray-200">
                      {appointment.description}
                    </p>
                  </div>
                )}
              </div>

              {/* Right Column: Cost & Payment */}
              <div className="space-y-6">
                {/* Cost Breakdown */}
                <Card className="border-gray-200 bg-gray-50">
                  <CardContent className="pt-6">
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Estimated Cost</span>
                        <span className="font-semibold text-gray-900">
                          {appointment.estimatedCost.toFixed(2)} ZAR
                        </span>
                      </div>
                      {appointment.actualCost && (
                        <div className="flex justify-between pt-3 border-t border-gray-300">
                          <span className="text-gray-600">Actual Cost</span>
                          <span className="font-semibold text-gray-900">
                            {appointment.actualCost.toFixed(2)} ZAR
                          </span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Payment Status */}
                <Card
                  className={
                    isPaid
                      ? "border-green-200 bg-green-50"
                      : "border-yellow-200 bg-yellow-50"
                  }
                >
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3 mb-3">
                      <CreditCard
                        className={`w-5 h-5 ${isPaid ? "text-green-600" : "text-yellow-600"}`}
                      />
                      <h4 className="font-semibold text-gray-900">
                        Payment Status
                      </h4>
                    </div>
                    <p
                      className={`font-semibold ${isPaid ? "text-green-700" : "text-yellow-700"}`}
                    >
                      {isPaid ? "✓ Paid" : "Pending Payment"}
                    </p>
                    {isPaid && appointment.paidAt && (
                      <p className="text-sm text-gray-600 mt-2">
                        Paid on{" "}
                        {new Date(appointment.paidAt).toLocaleDateString()}
                      </p>
                    )}
                  </CardContent>
                </Card>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-4">
                  {!isPaid && appointment.status !== "CANCELLED" && (
                    <Button className="flex-1 bg-blue-600 hover:bg-blue-700">
                      <CreditCard className="mr-2 w-4 h-4" />
                      Payment
                    </Button>
                  )}
                  {isCompleted && !appointment.review && (
                    <Button
                      className="flex-1 bg-amber-600 hover:bg-amber-700"
                      onClick={() => setIsReviewing(true)}
                    >
                      <Star className="mr-2 w-4 h-4" />
                      Leave Review
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Existing Review */}
        {appointment.review && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                Review
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-semibold text-gray-900">
                    {appointment.review.reviewer.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    {new Date(
                      appointment.review.createdAt,
                    ).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < appointment.review!.rating
                          ? "text-amber-400 fill-amber-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
              </div>
              {appointment.review.comment && (
                <p className="text-gray-700">{appointment.review.comment}</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Review Form */}
        {isReviewing && !appointment.review && (
          <Card className="border-blue-200">
            <CardHeader>
              <CardTitle>Share Your Experience</CardTitle>
              <CardDescription>
                Help other customers with your feedback
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitReview} className="space-y-4">
                {reviewError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    {reviewError}
                  </div>
                )}

                {/* Rating */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-3">
                    How would you rate this service?
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          setReviewData({ ...reviewData, rating: star })
                        }
                        className="p-1 transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-8 h-8 ${
                            star <= reviewData.rating
                              ? "text-amber-400 fill-amber-400"
                              : "text-gray-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Comment */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Comments (Optional)
                  </label>
                  <Textarea
                    placeholder="Share your experience, what went well, what could be improved..."
                    value={reviewData.comment}
                    onChange={(e) =>
                      setReviewData({ ...reviewData, comment: e.target.value })
                    }
                    className="resize-none"
                    rows={4}
                  />
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsReviewing(false);
                      setReviewData({ rating: 5, comment: "" });
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="flex-1 bg-blue-600 hover:bg-blue-700"
                    type="submit"
                    disabled={submittingReview}
                  >
                    {submittingReview ? "Submitting..." : "Submit Review"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
