"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addToWashQueue,
  getWashBays,
  getWashVehicles,
  WashBay,
  WashVehicle,
} from "@/lib/api";

interface OperatorCustomer {
  id: string;
  name: string;
  phone: string;
  address?: string | null;
}

export default function AddWashQueuePage() {
  const router = useRouter();
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [customers, setCustomers] = useState<OperatorCustomer[]>([]);
  const [selectedCustomer, setSelectedCustomer] =
    useState<OperatorCustomer | null>(null);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [bays, setBays] = useState<WashBay[]>([]);
  const [loadingBays, setLoadingBays] = useState(true);
  const [vehicles, setVehicles] = useState<WashVehicle[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [bayId, setBayId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [estimatedDuration, setEstimatedDuration] = useState(45);
  const [totalCost, setTotalCost] = useState<number>(0);

  const [collectionRequested, setCollectionRequested] = useState(false);
  const [collectionAddress, setCollectionAddress] = useState("");
  const [collectionTime, setCollectionTime] = useState("");

  const [dropoffRequested, setDropoffRequested] = useState(false);
  const [dropoffAddress, setDropoffAddress] = useState("");
  const [dropoffTime, setDropoffTime] = useState("");

  const [customerNotes, setCustomerNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadBays = async () => {
      try {
        setLoadingBays(true);
        const washBays = await getWashBays();
        setBays(washBays.filter((bay) => bay.isActive));
      } catch (err) {
        console.error(err);
        setError("Failed to load wash bays.");
      } finally {
        setLoadingBays(false);
      }
    };

    loadBays();
  }, []);

  const searchCustomers = async () => {
    const query = customerSearch.trim();

    if (query.length < 2) {
      setError("Enter at least 2 characters to search for a customer.");
      return;
    }

    try {
      setLoadingCustomers(true);
      setError(null);

      const response = await fetch(
        `/api/customers?search=${encodeURIComponent(query)}&limit=20`,
      );

      if (!response.ok) {
        throw new Error("Failed to fetch customers");
      }

      const data = await response.json();
      const nextCustomers = Array.isArray(data.data) ? data.data : [];
      setCustomers(nextCustomers);

      if (nextCustomers.length === 0) {
        setSelectedCustomer(null);
        setCustomerId("");
        setVehicles([]);
        setVehicleId("");
        setError("No customers matched that search.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to search customers.");
    } finally {
      setLoadingCustomers(false);
    }
  };

  const handleCustomerSelect = async (nextCustomerId: string) => {
    setCustomerId(nextCustomerId);
    setVehicleId("");

    const customer =
      customers.find((item) => item.id === nextCustomerId) ?? null;
    setSelectedCustomer(customer);

    if (!customer) {
      setVehicles([]);
      return;
    }

    setCollectionAddress((current) => current || customer.address || "");
    setDropoffAddress((current) => current || customer.address || "");

    try {
      setLoadingVehicles(true);
      const nextVehicles = await getWashVehicles(customer.id);
      setVehicles(nextVehicles);
    } catch (err) {
      console.error(err);
      setVehicles([]);
      setError("Failed to load vehicles for the selected customer.");
    } finally {
      setLoadingVehicles(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!customerId.trim()) {
      setError("Select a customer before creating the request.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      await addToWashQueue({
        customerId: customerId.trim(),
        bayId: bayId.trim() || undefined,
        vehicleId: vehicleId.trim() || undefined,
        estimatedDuration,
        totalCost,
        collectionRequested,
        collectionAddress: collectionAddress.trim() || undefined,
        collectionTime: collectionTime || undefined,
        dropoffRequested,
        dropoffAddress: dropoffAddress.trim() || undefined,
        dropoffTime: dropoffTime || undefined,
        customerNotes: customerNotes.trim() || undefined,
      });

      router.push("/washflow/queue");
    } catch (err) {
      setError(
        "Failed to submit wash request. Please check inputs and try again.",
      );
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          New Wash Queue Request
        </h1>
        <p className="text-gray-600 mt-1">
          Create a wash booking and optionally include collection and dropoff
          logistics.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-red-300 bg-red-50 text-red-800 px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 bg-white border border-gray-200 rounded-xl p-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3 md:col-span-2">
            <span className="text-sm text-gray-700 block">Customer *</span>
            <div className="flex gap-2">
              <input
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                className="flex-1 border border-gray-300 rounded-md px-3 py-2"
                placeholder="Search by customer name, phone, or email"
              />
              <button
                type="button"
                onClick={searchCustomers}
                disabled={loadingCustomers}
                className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                {loadingCustomers ? "Searching..." : "Search"}
              </button>
            </div>

            <select
              value={customerId}
              onChange={(e) => void handleCustomerSelect(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              required
            >
              <option value="">Select a customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} | {customer.phone}
                </option>
              ))}
            </select>

            {selectedCustomer && (
              <div className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900">
                <div className="font-medium">{selectedCustomer.name}</div>
                <div>{selectedCustomer.phone}</div>
                {selectedCustomer.address && (
                  <div>{selectedCustomer.address}</div>
                )}
              </div>
            )}
          </div>

          <label className="space-y-1">
            <span className="text-sm text-gray-700">Wash Bay</span>
            <select
              value={bayId}
              onChange={(e) => setBayId(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              disabled={loadingBays}
            >
              <option value="">
                {loadingBays ? "Loading bays..." : "Assign later / auto queue"}
              </option>
              {bays.map((bay) => (
                <option key={bay.id} value={bay.id}>
                  {bay.bayNumber} | {bay.location} | {bay.status}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-sm text-gray-700">Vehicle</span>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              disabled={!selectedCustomer || loadingVehicles}
            >
              <option value="">
                {!selectedCustomer
                  ? "Select a customer first"
                  : loadingVehicles
                    ? "Loading vehicles..."
                    : vehicles.length === 0
                      ? "No saved vehicles"
                      : "Select a vehicle"}
              </option>
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.make} {vehicle.model} | {vehicle.licensePlate}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-sm text-gray-700">
              Estimated Duration (minutes)
            </span>
            <input
              type="number"
              min={1}
              value={estimatedDuration}
              onChange={(e) => setEstimatedDuration(Number(e.target.value))}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
            />
          </label>

          <label className="space-y-1">
            <span className="text-sm text-gray-700">Estimated Cost (R)</span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={totalCost}
              onChange={(e) => setTotalCost(Number(e.target.value))}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
            />
          </label>
        </div>

        <div className="border border-gray-200 rounded-lg p-4 space-y-3">
          <label className="flex items-center gap-2 text-sm text-gray-800">
            <input
              type="checkbox"
              checked={collectionRequested}
              onChange={(e) => setCollectionRequested(e.target.checked)}
            />
            Collection requested
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-sm text-gray-700">Collection Address</span>
              <input
                value={collectionAddress}
                onChange={(e) => setCollectionAddress(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                placeholder="Pickup location"
              />
            </label>
            <label className="space-y-1">
              <span className="text-sm text-gray-700">Collection Time</span>
              <input
                type="datetime-local"
                value={collectionTime}
                onChange={(e) => setCollectionTime(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </label>
          </div>
        </div>

        <div className="border border-gray-200 rounded-lg p-4 space-y-3">
          <label className="flex items-center gap-2 text-sm text-gray-800">
            <input
              type="checkbox"
              checked={dropoffRequested}
              onChange={(e) => setDropoffRequested(e.target.checked)}
            />
            Dropoff requested (after wash)
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-sm text-gray-700">Dropoff Address</span>
              <input
                value={dropoffAddress}
                onChange={(e) => setDropoffAddress(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                placeholder="Return location"
              />
            </label>
            <label className="space-y-1">
              <span className="text-sm text-gray-700">Dropoff Time</span>
              <input
                type="datetime-local"
                value={dropoffTime}
                onChange={(e) => setDropoffTime(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              />
            </label>
          </div>
        </div>

        <label className="space-y-1 block">
          <span className="text-sm text-gray-700">Customer Notes</span>
          <textarea
            value={customerNotes}
            onChange={(e) => setCustomerNotes(e.target.value)}
            rows={3}
            className="w-full border border-gray-300 rounded-md px-3 py-2"
            placeholder="Optional notes"
          />
        </label>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Create Request"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/washflow/queue")}
            className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
