"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
import { PromoCodeInput } from "@/components/PromoCode";

interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
}

interface OrderItem {
  serviceType: "WASH_FOLD" | "IRONING" | "DRY_CLEANING";
  quantity: number;
  price: number;
}

export default function CreateOrderPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    customerId: "",
    pickupType: "PICKUP" as "PICKUP" | "DROPOFF",
    pickupAddress: "",
    pickupTime: "",
    pickupDate: "",
    items: [
      {
        serviceType: "WASH_FOLD" as const,
        quantity: 5,
        price: 150,
      },
    ],
    notes: "",
  });
  const [promoCode, setPromoCode] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);

  const serviceTypes = [
    { id: "WASH_FOLD", name: "Wash & Fold", basePrice: 30 },
    { id: "IRONING", name: "Ironing", basePrice: 40 },
    { id: "DRY_CLEANING", name: "Dry Cleaning", basePrice: 60 },
  ];

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(
        "http://localhost:3001/api/users/customers",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        const data = await response.json();
        setCustomers(data.data || data.customers || []);
      }
    } catch (err) {
      console.error("Failed to load customers:", err);
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalPrice = () => {
    return formData.items.reduce(
      (total, item) => total + item.price * item.quantity,
      0,
    );
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const newItems = [...formData.items];
    if (field === "serviceType") {
      newItems[index].serviceType = value;
      const service = serviceTypes.find((s) => s.id === value);
      if (service) {
        newItems[index].price = service.basePrice;
      }
    } else if (field === "quantity") {
      newItems[index].quantity = Math.max(1, parseInt(value) || 1);
    } else if (field === "price") {
      newItems[index].price = Math.max(0, parseFloat(value) || 0);
    }
    setFormData({ ...formData, items: newItems });
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [
        ...formData.items,
        {
          serviceType: "WASH_FOLD",
          quantity: 1,
          price: 30,
        },
      ],
    });
  };

  const removeItem = (index: number) => {
    if (formData.items.length > 1) {
      setFormData({
        ...formData,
        items: formData.items.filter((_, i) => i !== index),
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Validation
    if (!formData.customerId) {
      setError("Please select a customer");
      return;
    }
    if (!formData.pickupAddress) {
      setError("Please enter pickup address");
      return;
    }
    if (!formData.pickupDate) {
      setError("Please select pickup date");
      return;
    }
    if (!formData.pickupTime) {
      setError("Please select pickup time");
      return;
    }
    if (formData.items.length === 0) {
      setError("Please add at least one service");
      return;
    }

    try {
      setSubmitting(true);

      // Combine date and time
      const pickupDateTime = new Date(
        `${formData.pickupDate}T${formData.pickupTime}`,
      );

      const payload = {
        customerId: formData.customerId,
        pickupType: formData.pickupType || "PICKUP",
        pickupAddress: formData.pickupAddress,
        deliveryAddress:
          formData.pickupType === "DROPOFF"
            ? formData.pickupAddress
            : undefined,
        pickupTime: pickupDateTime.toISOString(),
        items: formData.items,
        notes: formData.notes,
        ...(promoCode && { promoCode }),
        ...(discountAmount > 0 && { discountAmount }),
      };

      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3001/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create order");
      }

      const data = await response.json();
      setSuccess(
        `✅ Order created successfully! Order ID: ${data.data?.id || data.id}`,
      );

      // Redirect after 2 seconds
      setTimeout(() => {
        router.push(`/dashboard/orders/${data.data?.id || data.id}`);
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create order");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Create New Order</h2>
        <p className="text-gray-600 mt-1">Add a new laundry delivery order</p>
      </div>

      {/* Success Message */}
      {success && (
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="pt-6">
            <p className="text-emerald-800">{success}</p>
          </CardContent>
        </Card>
      )}

      {/* Error Message */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-800">⚠️ {error}</p>
          </CardContent>
        </Card>
      )}

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Order Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Customer Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Customer *
              </label>
              <select
                value={formData.customerId}
                onChange={(e) =>
                  setFormData({ ...formData, customerId: e.target.value })
                }
                disabled={loading}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              >
                <option value="">Select a customer...</option>
                {customers.map((customer: any) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} ({customer.phone})
                  </option>
                ))}
              </select>
            </div>

            {/* Pickup Address */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Pickup Type *
              </label>
              <select
                value={formData.pickupType || "PICKUP"}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    pickupType: e.target.value as "PICKUP" | "DROPOFF",
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="PICKUP">Pickup: We collect from customer</option>
                <option value="DROPOFF">
                  Dropoff: Customer drops off at store
                </option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Pickup Address *
              </label>
              <Input
                placeholder="123 Main Street, Johannesburg"
                value={formData.pickupAddress}
                onChange={(e) =>
                  setFormData({ ...formData, pickupAddress: e.target.value })
                }
                className="w-full"
              />
            </div>

            {/* Pickup Date & Time */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Pickup Date *
                </label>
                <Input
                  type="date"
                  value={formData.pickupDate}
                  onChange={(e) =>
                    setFormData({ ...formData, pickupDate: e.target.value })
                  }
                  className="w-full"
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Pickup Time *
                </label>
                <Input
                  type="time"
                  value={formData.pickupTime}
                  onChange={(e) =>
                    setFormData({ ...formData, pickupTime: e.target.value })
                  }
                  className="w-full"
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes (Optional)
              </label>
              <textarea
                placeholder="Special instructions, material care info, etc."
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Services */}
      <Card>
        <CardHeader>
          <CardTitle>Services & Pricing</CardTitle>
          <CardDescription>Select services and quantities</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {formData.items.map((item, index) => (
            <div key={index} className="border rounded-lg p-4 space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Service
                  </label>
                  <select
                    value={item.serviceType}
                    onChange={(e) =>
                      handleItemChange(index, "serviceType", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {serviceTypes.map((service: any) => (
                      <option key={service.id} value={service.id}>
                        {service.name} (R{service.basePrice})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity (kg)
                  </label>
                  <Input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) =>
                      handleItemChange(index, "quantity", e.target.value)
                    }
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Unit Price
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={item.price}
                    onChange={(e) =>
                      handleItemChange(index, "price", e.target.value)
                    }
                    className="w-full"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t">
                <span className="font-medium text-gray-900">Subtotal:</span>
                <span className="text-lg font-bold text-blue-600">
                  R{(item.price * item.quantity).toFixed(2)}
                </span>
                {formData.items.length > 1 && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => removeItem(index)}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            onClick={addItem}
            className="w-full"
          >
            + Add Another Service
          </Button>
        </CardContent>
      </Card>

      {/* Promo Code */}
      <Card>
        <CardHeader>
          <CardTitle>Apply Discount (Optional)</CardTitle>
          <CardDescription>
            Enter a promo code for additional savings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <Input
                placeholder="Enter promo code"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                className="col-span-2"
              />
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  if (!promoCode) {
                    alert("Please enter a promo code");
                    return;
                  }
                  // The actual validation would happen when applying in the API
                  // For now, just show the selected code
                }}
              >
                Validate
              </Button>
            </div>
            {promoCode && (
              <Badge
                variant="outline"
                className="bg-green-50 text-green-700 border-green-300"
              >
                ✓ Code Applied: {promoCode}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Subtotal:</span>
              <span className="font-medium">
                R{calculateTotalPrice().toFixed(2)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount ({promoCode}):</span>
                <span>-R{discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold text-blue-600 pt-4 border-t border-blue-200">
              <span>Total:</span>
              <span>
                R{(calculateTotalPrice() - discountAmount).toFixed(2)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-4">
        <Link href="/dashboard/orders" className="flex-1">
          <Button variant="outline" className="w-full">
            Cancel
          </Button>
        </Link>
        <Button
          onClick={handleSubmit}
          disabled={submitting}
          className="flex-1 bg-blue-600 hover:bg-blue-700"
        >
          {submitting ? "Creating Order..." : "Create Order"}
        </Button>
      </div>
    </div>
  );
}
