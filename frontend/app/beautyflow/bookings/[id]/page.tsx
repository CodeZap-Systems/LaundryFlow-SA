"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  Calendar,
  Clock,
  User,
  Phone,
  Star,
  MessageSquare,
} from "lucide-react";

interface Stylist {
  id: string;
  user: {
    name: string;
    phone: string;
  };
}

interface Service {
  id: string;
  name: string;
  estimatedTime: number;
  basePrice: number;
}

interface Review {
  id: string;
  rating: number;
  comment?: string;
}

interface Booking {
  id: string;
  customerId: string;
  stylistId: string;
  serviceId: string;
  bookingDate: string;
  bookingTime: string;
  status: string;
  depositAmount: number;
  totalAmount: number;
  isPaid: boolean;
  paidAt?: string;
  notes?: string;
  completedAt?: string;
  createdAt: string;
  customer: {
    name: string;
    phone: string;
  };
  stylist: Stylist;
  service: Service;
  review?: Review;
}

const statusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  IN_PROGRESS: "bg-purple-100 text-purple-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
};

export default function BookingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = params.id as string;

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewData, setReviewData] = useState({
    rating: 5,
    comment: "",
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  const isSuccess = searchParams.get("success") === "true";

  useEffect(() => {
    if (id) {
      fetchBooking();
    }
  }, [id]);

  const fetchBooking = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api";
      const response = await fetch(`${apiBase}/beautyflow/appointments/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch booking details");
      }

      const data = await response.json();
      setBooking(data.data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load booking");
    } finally {
      setLoading(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSubmittingReview(true);
      const token = localStorage.getItem("token");
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api";
      const response = await fetch(
        `${apiBase}/beautyflow/appointments/${id}/review`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(reviewData),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to submit review");
      }

      const data = await response.json();
      setBooking((prev) =>
        prev
          ? {
              ...prev,
              review: data.data,
            }
          : null,
      );
      setShowReviewForm(false);
      setReviewData({ rating: 5, comment: "" });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50 p-6">
        <div className="max-w-4xl mx-auto">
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

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-6"
          >
            <ArrowLeft className="mr-2 w-4 h-4" />
            Back
          </Button>
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-700">{error || "Booking not found"}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <Button variant="ghost" onClick={() => router.back()} className="mb-6">
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Bookings
        </Button>

        {/* Success Message */}
        {isSuccess && (
          <Card className="mb-6 border-green-200 bg-green-50">
            <CardContent className="pt-6">
              <p className="text-green-700 font-semibold">
                ✓ Booking confirmed! Check your email for details.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Main Booking Card */}
        <Card className="mb-6 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-rose-500 to-pink-500 text-white">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-2xl text-white">
                  {booking.service.name}
                </CardTitle>
                <CardDescription className="text-rose-100">
                  Booking ID: {booking.id.substring(0, 8)}...
                </CardDescription>
              </div>
              <Badge
                className={`${statusColors[booking.status]} text-base py-2 px-3`}
              >
                {booking.status}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="pt-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Left: Booking Details */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-6">
                  Appointment Details
                </h3>

                {/* Date & Time */}
                <div className="space-y-4 mb-8">
                  <div className="flex items-start gap-4">
                    <Calendar className="w-5 h-5 text-rose-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-gray-600">Date</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {new Date(booking.bookingDate).toLocaleDateString(
                          "en-US",
                          {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                          },
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <Clock className="w-5 h-5 text-rose-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-gray-600">Time</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {booking.bookingTime}
                      </p>
                      <p className="text-sm text-gray-500">
                        ~{booking.service.estimatedTime} minutes
                      </p>
                    </div>
                  </div>
                </div>

                {/* Service Info */}
                <div className="bg-gray-50 p-4 rounded-lg mb-8">
                  <h4 className="font-semibold text-gray-900 mb-2">Service</h4>
                  <p className="text-gray-600 mb-2">{booking.service.name}</p>
                  <p className="text-lg font-semibold text-rose-600">
                    {booking.service.basePrice} ZAR
                  </p>
                </div>

                {/* Notes */}
                {booking.notes && (
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <h4 className="font-semibold text-gray-900 mb-2">
                      Special Requests
                    </h4>
                    <p className="text-gray-700">{booking.notes}</p>
                  </div>
                )}
              </div>

              {/* Right: Stylist & Payment Info */}
              <div>
                {/* Stylist Card */}
                <div className="mb-8 p-6 bg-gradient-to-br from-rose-50 to-pink-50 border border-rose-200 rounded-lg">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Your Stylist
                  </h3>
                  <div className="flex items-start gap-4 mb-4">
                    <User className="w-12 h-12 bg-rose-200 rounded-full p-2.5 text-rose-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">
                        {booking.stylist.user.name}
                      </p>
                      <p className="text-sm text-gray-600 flex items-center gap-2 mt-2">
                        <Phone className="w-4 h-4" />
                        {booking.stylist.user.phone}
                      </p>
                    </div>
                  </div>
                  <Link href={`/beautyflow/stylists/${booking.stylistId}`}>
                    <Button variant="outline" className="w-full">
                      View Stylist Profile
                    </Button>
                  </Link>
                </div>

                {/* Payment Info */}
                <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                  <h4 className="font-semibold text-gray-900 mb-4">
                    Payment Details
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center pb-3 border-b">
                      <span className="text-gray-600">Service Price:</span>
                      <span className="font-semibold text-gray-900">
                        {booking.totalAmount} ZAR
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-3 border-b">
                      <span className="text-gray-600">Deposit (50%):</span>
                      <span className="font-semibold text-gray-900">
                        {booking.depositAmount.toFixed(0)} ZAR
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-gray-600">Balance Due:</span>
                      <span className="font-bold text-lg text-rose-600">
                        {(booking.totalAmount - booking.depositAmount).toFixed(
                          0,
                        )}{" "}
                        ZAR
                      </span>
                    </div>
                  </div>

                  {/* Payment Status */}
                  {booking.isPaid ? (
                    <div className="mt-4 p-3 bg-green-100 text-green-800 rounded-lg text-sm font-medium">
                      ✓ Deposit Paid on{" "}
                      {new Date(booking.paidAt!).toLocaleDateString()}
                    </div>
                  ) : (
                    <Button className="w-full mt-4 bg-rose-600 hover:bg-rose-700">
                      Pay Deposit Now
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Review Section */}
        {booking.status === "COMPLETED" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500" />
                Leave a Review
              </CardTitle>
            </CardHeader>
            <CardContent>
              {booking.review ? (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="flex">
                      {(() => {
                        const rating = booking.review?.rating ?? 0;
                        return [...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-5 h-5 ${
                              i < rating
                                ? "fill-yellow-400 text-yellow-400"
                                : "text-gray-300"
                            }`}
                          />
                        ));
                      })()}
                    </div>
                    <span className="text-sm font-semibold text-gray-900">
                      {booking.review?.rating ?? 0} / 5 stars
                    </span>
                  </div>
                  {booking.review.comment && (
                    <p className="text-gray-700">{booking.review.comment}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-3">
                    Thank you for your review!
                  </p>
                </div>
              ) : (
                <>
                  {!showReviewForm ? (
                    <Button
                      onClick={() => setShowReviewForm(true)}
                      className="w-full bg-rose-600 hover:bg-rose-700"
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Write a Review
                    </Button>
                  ) : (
                    <form onSubmit={handleReviewSubmit} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Rating
                        </label>
                        <div className="flex gap-2">
                          {[1, 2, 3, 4, 5].map((rating) => (
                            <button
                              key={rating}
                              type="button"
                              onClick={() =>
                                setReviewData((prev) => ({ ...prev, rating }))
                              }
                              className="focus:outline-none"
                            >
                              <Star
                                className={`w-8 h-8 ${
                                  rating <= reviewData.rating
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "text-gray-300"
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Comment (optional)
                        </label>
                        <textarea
                          value={reviewData.comment}
                          onChange={(e) =>
                            setReviewData((prev) => ({
                              ...prev,
                              comment: e.target.value,
                            }))
                          }
                          placeholder="Share your experience..."
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent resize-none"
                          rows={4}
                        />
                      </div>

                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowReviewForm(false)}
                          disabled={submittingReview}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={submittingReview}
                          className="flex-1 bg-rose-600 hover:bg-rose-700"
                        >
                          {submittingReview ? "Submitting..." : "Submit Review"}
                        </Button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
