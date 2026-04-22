/**
 * Customer Portal - Order Details & Tracking
 * Shows detailed order information and live tracking
 */

"use client";

export const dynamic = "force-dynamic";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

interface Order {
  id: string;
  customerId: string;
  driverId?: string;
  service: string;
  status: string;
  price: number;
  pickupTime: string;
  deliveryAddress: string;
  pickupAddress: string;
  createdAt: string;
  isPaid: boolean;
  paymentReference?: string;
  pickupType?: string;
  driver?: {
    name: string;
    phone: string;
    vehicleType: string;
    vehiclePlate: string;
    rating: number;
  };
  rating?: number;
}

const getStatusSteps = (pickupType?: string) => {
  const isDropoff = pickupType === "DROPOFF";
  return [
    {
      key: "PENDING",
      label: "Order Received",
      description: "Your order has been placed",
    },
    {
      key: "DROPOFF_PENDING",
      label: "Dropoff Pending",
      description: "Awaiting customer to dropoff at store",
    },
    {
      key: "DROPOFF_RECEIVED",
      label: "Dropoff received",
      description: "Store has received customer dropoff",
    },
    {
      key: "PICKUP_SCHEDULED",
      label: isDropoff ? "Dropoff Scheduled" : "Pickup Scheduled",
      description: isDropoff
        ? "Bring your laundry to the store"
        : "Driver pickup confirmed",
    },
    {
      key: "PICKED_UP",
      label: isDropoff ? "Dropped off" : "Picked Up",
      description: isDropoff
        ? "Laundry received at store"
        : "Driver collected your laundry",
    },
    { key: "WASHING", label: "Washing", description: "Being processed" },
    {
      key: "READY",
      label: isDropoff ? "Ready for pickup" : "Ready for delivery",
      description: isDropoff
        ? "Your laundry is ready for collection at the store"
        : "Your laundry is ready to be delivered",
    },
    {
      key: "OUT_FOR_DELIVERY",
      label: isDropoff ? "Ready for in-store collection" : "Out for Delivery",
      description: isDropoff
        ? "Prepare to collect from store"
        : "On the way to you",
    },
    { key: "COMPLETED", label: "Completed", description: "Order completed" },
  ];
};

export default function OrderDetailPage({
  params,
}: {
  params: { orderId: string };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [rating, setRating] = useState(0);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const showRateDialog = searchParams.get("action") === "rate";

  const loadOrderDetails = useCallback(async () => {
    try {
      const token = localStorage.getItem("customerToken");
      if (!token) {
        router.push("/customer/login");
        return;
      }

      const response = await fetch(`/api/customer/orders/${params.orderId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error("Failed to load order details");
      }

      const data = await response.json();
      setOrder(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load order");
    } finally {
      setIsLoading(false);
    }
  }, [router, params.orderId]);

  useEffect(() => {
    loadOrderDetails();
    // Auto-refresh every 30 seconds
    const interval = setInterval(loadOrderDetails, 30000);
    return () => clearInterval(interval);
  }, [loadOrderDetails]);

  const handleSubmitRating = async (stars: number) => {
    setIsSubmittingRating(true);
    try {
      const token = localStorage.getItem("customerToken");
      const response = await fetch(
        `/api/customer/orders/${params.orderId}/rate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ rating: stars }),
        },
      );

      if (!response.ok) {
        throw new Error("Failed to submit rating");
      }

      setRating(stars);
      setRatingSubmitted(true);
      setTimeout(() => {
        router.push("/customer");
      }, 1500);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to submit rating");
    } finally {
      setIsSubmittingRating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-green-200 border-t-green-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || "Order not found"}</p>
          <Link
            href="/customer"
            className="inline-block px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Return to Orders
          </Link>
        </div>
      </div>
    );
  }

  const statusSteps = getStatusSteps(order.pickupType);
  const currentStepIndex = statusSteps.findIndex((s) => s.key === order.status);
  const progressPercent = ((currentStepIndex + 1) / statusSteps.length) * 100;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <Link
          href="/customer"
          className="text-green-600 hover:text-green-700 font-semibold mb-6 inline-block"
        >
          ← Back to Orders
        </Link>

        {/* Order Header Card */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                {order.service}
              </h1>
              <p className="text-gray-600">Order #{order.id.slice(0, 8)}</p>
            </div>
            <div className="text-right">
              <p className="text-4xl font-bold text-green-600">
                R{order.price}
              </p>
              <p className="text-sm text-gray-600 mt-2">
                {order.isPaid ? "✅ Paid" : "⏳ Pending Payment"}
              </p>
            </div>
          </div>

          {/* Order Info Grid */}
          <div className="grid grid-cols-2 gap-6 pt-6 border-t border-gray-200">
            <div>
              <p className="text-gray-600 text-sm mb-1">
                {order.pickupType === "DROPOFF"
                  ? "Store Dropoff Location"
                  : "Pickup Location"}
              </p>
              <p className="font-semibold text-gray-800">
                {order.pickupAddress}
              </p>
            </div>
            <div>
              <p className="text-gray-600 text-sm mb-1">
                {order.pickupType === "DROPOFF"
                  ? "Collection Pickup Location"
                  : "Delivery Location"}
              </p>
              <p className="font-semibold text-gray-800">
                {order.deliveryAddress || "Customer Address"}
              </p>
            </div>
            <div>
              <p className="text-gray-600 text-sm mb-1">
                {order.pickupType === "DROPOFF"
                  ? "Dropoff Time"
                  : "Scheduled Pickup"}
              </p>
              <p className="font-semibold text-gray-800">
                {new Date(order.pickupTime).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-gray-600 text-sm mb-1">Order Date</p>
              <p className="font-semibold text-gray-800">
                {new Date(order.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>

        {/* Progress Tracking */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">
            Delivery Progress
          </h2>

          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>Status</span>
              <span>{Math.round(progressPercent)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
          </div>

          {/* Status Timeline */}
          <div className="space-y-4">
            {statusSteps.map((step, index) => {
              const isCompleted = index <= currentStepIndex;
              const isCurrent = index === currentStepIndex;

              return (
                <div key={step.key} className="flex gap-4">
                  {/* Timeline Dot */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white transition ${
                        isCompleted ? "bg-green-600" : "bg-gray-300"
                      }`}
                    >
                      {isCompleted ? "✓" : index + 1}
                    </div>
                    {index < statusSteps.length - 1 && (
                      <div
                        className={`w-1 h-12 my-1 ${
                          isCompleted ? "bg-green-600" : "bg-gray-300"
                        }`}
                      ></div>
                    )}
                  </div>

                  {/* Timeline Content */}
                  <div className="pb-4">
                    <h3
                      className={`font-semibold text-lg ${
                        isCurrent
                          ? "text-green-600"
                          : isCompleted
                            ? "text-gray-800"
                            : "text-gray-400"
                      }`}
                    >
                      {step.label}
                    </h3>
                    <p className="text-gray-600 text-sm">{step.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Driver Info (if assigned) */}
        {order.driver && (
          <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              Your Driver
            </h2>

            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-800 mb-1">
                  {order.driver.name}
                </h3>
                <div className="space-y-2 text-sm">
                  <p className="text-gray-600">
                    <span className="font-semibold">Vehicle:</span>{" "}
                    {order.driver.vehicleType} - {order.driver.vehiclePlate}
                  </p>
                  <p className="text-gray-600">
                    <span className="font-semibold">Contact:</span>{" "}
                    <a
                      href={`tel:${order.driver.phone}`}
                      className="text-green-600 hover:text-green-700"
                    >
                      {order.driver.phone}
                    </a>
                  </p>
                  <p className="text-gray-600">
                    <span className="font-semibold">Rating:</span>{" "}
                    {"⭐".repeat(Math.floor(order.driver.rating))}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <a
                  href={`https://wa.me/${order.driver.phone.replace(/[^0-9]/g, "")}`}
                  className="inline-block px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                >
                  💬 Message Driver
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Rating Dialog */}
        {showRateDialog && order.status === "COMPLETED" && !order.rating && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl p-8 max-w-sm w-full">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                Rate Your Service
              </h2>
              <p className="text-gray-600 mb-6">
                How was your {order.service} experience?
              </p>

              {ratingSubmitted ? (
                <div className="text-center py-8">
                  <div className="text-5xl mb-4">❤️</div>
                  <p className="text-lg font-bold text-green-600 mb-2">
                    Thank you!
                  </p>
                  <p className="text-gray-600 text-sm">
                    Your rating helps us improve our service
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Star Rating */}
                  <div className="flex justify-center gap-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setRating(star)}
                        className={`text-4xl transition ${
                          star <= rating
                            ? "scale-125"
                            : "opacity-50 hover:opacity-100"
                        }`}
                      >
                        ⭐
                      </button>
                    ))}
                  </div>

                  {/* Buttons */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => router.push("/customer")}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                    >
                      Skip
                    </button>
                    <button
                      onClick={() => handleSubmitRating(rating)}
                      disabled={rating === 0 || isSubmittingRating}
                      className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      {isSubmittingRating ? "Submitting..." : "Submit"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Zula Branding Footer */}
        <div className="text-center py-8">
          <p className="text-gray-600 text-sm">
            Powered by <span className="font-bold text-green-600">Zula</span>
          </p>
          <p className="text-gray-500 text-xs mt-2">
            Run your business on WhatsApp like this. Start free → zula.co.za
          </p>
        </div>
      </div>
    </div>
  );
}
