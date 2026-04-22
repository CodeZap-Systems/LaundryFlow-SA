"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import axios from "axios";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Loader2,
  ArrowLeft,
  DollarSign,
  Truck,
  CheckCircle2,
} from "lucide-react";
import { OrderReviewComponent, ReviewDisplay } from "@/components/OrderReview";
import { DriverTrackingMap } from "@/components/DriverTrackingWithMap";

interface OrderItem {
  id?: string;
  serviceType?: string;
  quantity?: number;
  price?: number;
}

interface Order {
  id: string;
  customerId?: string;
  picketupAddress?: string;
  pickupTime?: string;
  status?: string;
  price?: number;
  totalAmount?: number;
  isPaid?: boolean;
  paidAt?: string;
  items?: OrderItem[];
  driverId?: string;
  driver?: any;
  createdAt?: string;
  completedAt?: string;
  [key: string]: any;
}

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [paymentLink, setPaymentLink] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`/api/orders/${orderId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setOrder(response.data);
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to fetch order");
        console.error("Error fetching order:", err);
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

  const handleStatusUpdate = async (newStatus) => {
    try {
      setUpdating(true);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `/api/orders/${orderId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setOrder(response.data);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update order status");
      console.error("Error updating order:", err);
    } finally {
      setUpdating(false);
    }
  };

  const handleInitiatePayment = async () => {
    try {
      setUpdating(true);
      const amount = Number(order?.totalAmount ?? order?.price ?? 0);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Invalid order total for payment");
      }
      const target = `/vodapay/payment?orderId=${encodeURIComponent(String(orderId))}&amount=${encodeURIComponent(amount)}`;
      setPaymentLink(target);
      router.push(target);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to initiate payment");
      console.error("Error initiating payment:", err);
    } finally {
      setUpdating(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      PENDING: "bg-yellow-100 text-yellow-800",
      PICKUP_SCHEDULED: "bg-blue-100 text-blue-800",
      PICKED_UP: "bg-purple-100 text-purple-800",
      WASHING: "bg-indigo-100 text-indigo-800",
      READY: "bg-cyan-100 text-cyan-800",
      OUT_FOR_DELIVERY: "bg-orange-100 text-orange-800",
      COMPLETED: "bg-green-100 text-green-800",
      CANCELLED: "bg-red-100 text-red-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen p-6">
        <Button variant="ghost" onClick={() => router.back()} className="mb-6">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-800">{error || "Order not found"}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-gray-50">
      <Button variant="ghost" onClick={() => router.back()} className="mb-6">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      <div className="grid gap-6">
        {/* Header Card */}
        <Card>
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-3xl">
                  Order #{order.id.slice(0, 8)}
                </CardTitle>
                <CardDescription className="mt-2">
                  Created{" "}
                  {order.createdAt
                    ? new Date(order.createdAt).toLocaleDateString()
                    : "N/A"}
                </CardDescription>
              </div>
              <Badge
                className={`text-lg px-4 py-2 ${getStatusColor(order.status || "")}`}
              >
                {(order.status || "").replace(/_/g, " ")}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Amount
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  R{(order.totalAmount || order.price || 0).toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Payment Status
                </p>
                <Badge variant="outline" className="mt-1">
                  {order.isPaid ? "✓ Paid" : "⏳ Pending"}
                </Badge>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Sage Status</p>
                <Badge variant="outline" className="mt-1">
                  {order.sageInvoiceId
                    ? "✓ Invoice #" + order.invoiceNumber
                    : "⏳ Not Synced"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="details" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="items">Items</TabsTrigger>
            <TabsTrigger value="driver">Driver</TabsTrigger>
            <TabsTrigger value="tracking">Tracking</TabsTrigger>
            <TabsTrigger value="payment">Payment</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details">
            <Card>
              <CardHeader>
                <CardTitle>Order Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">
                      Pickup Information
                    </h4>
                    <div className="space-y-2 text-sm text-gray-600">
                      <p>
                        <span className="font-medium">Address:</span>{" "}
                        {order.pickupAddress || "N/A"}
                      </p>
                      <p>
                        <span className="font-medium">Time:</span>{" "}
                        {order.pickupTime
                          ? new Date(order.pickupTime).toLocaleString()
                          : "N/A"}
                      </p>
                      {order.weightEstimate && (
                        <p>
                          <span className="font-medium">Weight Estimate:</span>{" "}
                          {order.weightEstimate} kg
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">
                      Status Timeline
                    </h4>
                    <div className="space-y-2 text-sm text-gray-600">
                      <p>
                        <span className="font-medium">Current Status:</span>{" "}
                        <span
                          className={`inline-block px-2 py-1 rounded text-xs font-medium mt-1 ${getStatusColor(order.status)}`}
                        >
                          {order.status}
                        </span>
                      </p>
                      {order.completedAt && (
                        <p>
                          <span className="font-medium">Completed:</span>{" "}
                          {new Date(order.completedAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {order.notes && (
                  <div className="pt-4 border-t">
                    <h4 className="font-semibold text-gray-900 mb-2">Notes</h4>
                    <p className="text-sm text-gray-600">{order.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Items Tab */}
          <TabsContent value="items">
            <Card>
              <CardHeader>
                <CardTitle>Order Items</CardTitle>
              </CardHeader>
              <CardContent>
                {order.items && order.items.length > 0 ? (
                  <div className="space-y-3">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-4 border rounded-lg bg-gray-50"
                      >
                        <div>
                          <p className="font-medium text-gray-900">
                            {item.serviceType}
                          </p>
                          <p className="text-sm text-gray-600">
                            Quantity: {item.quantity}
                          </p>
                        </div>
                        <p className="font-semibold text-gray-900">
                          R{(item.price ?? 0).toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600">No items in this order</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Driver Tab */}
          <TabsContent value="driver">
            <Card>
              <CardHeader>
                <CardTitle>Driver Assignment</CardTitle>
              </CardHeader>
              <CardContent>
                {order.driver ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 p-4 border rounded-lg bg-gray-50">
                      <Truck className="w-8 h-8 text-blue-600" />
                      <div>
                        <p className="font-semibold text-gray-900">
                          {order.driver.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          {order.driver.vehicleType}
                        </p>
                      </div>
                    </div>
                    {order.driver.phone && (
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Contact:</span>{" "}
                        {order.driver.phone}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-6 text-gray-500">
                    <p>No driver assigned yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payment Tab */}
          <TabsContent value="payment">
            <Card>
              <CardHeader>
                <CardTitle>Payment Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">Amount Due</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        R{(order.totalAmount || order.price || 0).toFixed(2)}
                      </p>
                    </div>
                    <DollarSign className="w-8 h-8 text-green-600" />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 border rounded-lg bg-gray-50">
                      <p className="text-sm font-medium text-gray-600">
                        Payment Status
                      </p>
                      {order.isPaid ? (
                        <div className="flex items-center gap-2 mt-2">
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                          <span className="text-green-600 font-medium">
                            Paid
                          </span>
                        </div>
                      ) : (
                        <p className="text-orange-600 font-medium mt-2">
                          Pending Payment
                        </p>
                      )}
                    </div>

                    <div className="p-4 border rounded-lg bg-gray-50">
                      <p className="text-sm font-medium text-gray-600">
                        Sage Status
                      </p>
                      <p className="text-sm text-gray-600 mt-2">
                        {order.sageInvoiceId
                          ? `Invoice #${order.invoiceNumber}`
                          : "Not synced to Sage"}
                      </p>
                    </div>
                  </div>

                  {order.isPaid && (
                    <a
                      href={`${
                        process.env.NEXT_PUBLIC_API_URL || "/api"
                      }/invoices/${order.id}/pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block"
                    >
                      <Button variant="outline" className="mt-2">
                        Download Invoice
                      </Button>
                    </a>
                  )}

                  {order.isPaid && order.paidAt && (
                    <div className="p-4 border-l-4 border-green-500 bg-green-50">
                      <p className="text-sm font-medium text-gray-600">
                        Paid On
                      </p>
                      <p className="text-gray-900 mt-1">
                        {new Date(order.paidAt).toLocaleString()}
                      </p>
                    </div>
                  )}

                  {order.paymentReference && (
                    <div className="p-4 border rounded-lg bg-gray-50">
                      <p className="text-sm font-medium text-gray-600">
                        Payment Reference
                      </p>
                      <p className="text-xs text-gray-600 mt-2 font-mono">
                        {order.paymentReference}
                      </p>
                    </div>
                  )}
                </div>

                {!order.isPaid && (
                  <Button
                    onClick={handleInitiatePayment}
                    disabled={updating}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    {updating ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <DollarSign className="w-4 h-4 mr-2" />
                        Pay Now
                      </>
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tracking Tab */}
          <TabsContent value="tracking">
            <Card>
              <CardHeader>
                <CardTitle>Driver Tracking & Location</CardTitle>
                <CardDescription>
                  Real-time GPS location of your driver during delivery
                </CardDescription>
              </CardHeader>
              <CardContent>
                {order.driverId ? (
                  <DriverTrackingMap
                    orderId={orderId as string}
                    autoRefresh={true}
                  />
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>Driver not yet assigned to this order</p>
                    <p className="text-sm mt-2">
                      Location tracking will be available once a driver is
                      assigned
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Reviews Tab */}
          <TabsContent value="reviews">
            <Card>
              <CardHeader>
                <CardTitle>Order Review & Rating</CardTitle>
                <CardDescription>
                  {order.status === "COMPLETED"
                    ? "Rate your experience with this laundry service"
                    : "Reviews are available after order completion"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {order.status === "COMPLETED" ? (
                  <OrderReviewComponent
                    orderId={orderId as string}
                    onSubmit={async () => {
                      setOrder((prev) =>
                        prev ? { ...prev, reviewed: true } : null,
                      );
                    }}
                  />
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>⏳ Order is still in progress</p>
                    <p className="text-sm mt-2">
                      You'll be able to rate this order once it's completed
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Status Update Actions */}
        {!["COMPLETED", "CANCELLED"].includes(order.status || "") && (
          <Card>
            <CardHeader>
              <CardTitle>Update Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {[
                  "PICKUP_SCHEDULED",
                  "PICKED_UP",
                  "WASHING",
                  "READY",
                  "OUT_FOR_DELIVERY",
                  "COMPLETED",
                  "CANCELLED",
                ].map((status) => (
                  <Button
                    key={status}
                    variant={order.status === status ? "default" : "outline"}
                    onClick={() => handleStatusUpdate(status)}
                    disabled={updating || order.status === status}
                  >
                    {status.replace(/_/g, " ")}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
