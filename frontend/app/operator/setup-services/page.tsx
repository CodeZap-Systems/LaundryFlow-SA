"use client";

export const dynamic = "force-dynamic";

import React, { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle, AlertCircle, Loader, Plus, Trash2 } from "lucide-react";

interface Service {
  id?: string;
  name: string;
  description: string;
  basePrice: number;
  estimatedTime: number;
  icon: string;
  serviceType: string;
  templateName?: string;
}

const TEMPLATES: Service[] = [
  {
    name: "Wash & Fold",
    description: "Standard washing and folding service",
    basePrice: 50,
    estimatedTime: 48,
    icon: "🧺",
    serviceType: "WASH_FOLD",
    templateName: "WASH_FOLD",
  },
  {
    name: "Dry Cleaning",
    description: "Professional dry cleaning for delicate fabrics",
    basePrice: 150,
    estimatedTime: 72,
    icon: "✨",
    serviceType: "DRY_CLEANING",
    templateName: "DRY_CLEANING",
  },
  {
    name: "Duvet & Linen",
    description: "Specialized care for bedding and linens",
    basePrice: 100,
    estimatedTime: 96,
    icon: "🛏️",
    serviceType: "WASH_FOLD",
    templateName: "DUVET_LINEN",
  },
  {
    name: "Express Service",
    description: "24-hour turnaround service",
    basePrice: 100,
    estimatedTime: 24,
    icon: "⚡",
    serviceType: "WASH_FOLD",
    templateName: "EXPRESS",
  },
  {
    name: "Ironing Only",
    description: "Professional ironing and finishing",
    basePrice: 50,
    estimatedTime: 48,
    icon: "👔",
    serviceType: "IRONING",
    templateName: "IRONING",
  },
];

type SetupStep = "templates" | "pricing" | "complete";

function SetupServicesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const businessId = searchParams.get("businessId");

  const [step, setStep] = useState<SetupStep>("templates");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedTemplates, setSelectedTemplates] = useState<string[]>([]);
  const [customServices, setCustomServices] = useState<Service[]>([]);
  const [newCustomService, setNewCustomService] = useState<Partial<Service>>({
    name: "",
    description: "",
    basePrice: 0,
    estimatedTime: 48,
    icon: "🧺",
    serviceType: "WASH_FOLD",
  });

  useEffect(() => {
    if (!businessId) {
      setError("Business ID not found. Please signup again.");
    }
  }, [businessId]);

  const handleTemplateSelect = (templateName: string) => {
    setSelectedTemplates((prev) =>
      prev.includes(templateName)
        ? prev.filter((t) => t !== templateName)
        : [...prev, templateName],
    );
  };

  const handleAddCustomService = () => {
    if (!newCustomService.name || !newCustomService.basePrice) {
      setError("Please fill in service name and price");
      return;
    }

    setCustomServices([
      ...customServices,
      {
        ...newCustomService,
        basePrice: newCustomService.basePrice || 0,
        estimatedTime: newCustomService.estimatedTime || 48,
      } as Service,
    ]);

    setNewCustomService({
      name: "",
      description: "",
      basePrice: 0,
      estimatedTime: 48,
      icon: "🧺",
      serviceType: "WASH_FOLD",
    });

    setError("");
  };

  const handleRemoveCustomService = (index: number) => {
    setCustomServices((prev) => prev.filter((_, i) => i !== index));
  };

  const getSelectedTemplateCount = () => {
    return selectedTemplates.length + customServices.length;
  };

  const handleSetupServices = async () => {
    if (getSelectedTemplateCount() === 0) {
      setError("Please select at least one service");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Create services from templates
      if (selectedTemplates.length > 0) {
        const response = await fetch(`/api/services/${businessId}/setup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ selectedTemplates }),
        });

        if (!response.ok) {
          throw new Error("Failed to setup template services");
        }
      }

      // Create custom services
      for (const service of customServices) {
        const response = await fetch(`/api/services/${businessId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(service),
        });

        if (!response.ok) {
          throw new Error("Failed to create custom service");
        }
      }

      setSuccess("Services configured successfully!");
      setStep("complete");

      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        router.push("/dashboard");
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup failed");
    } finally {
      setLoading(false);
    }
  };

  if (!businessId) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md">
          <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2 text-center">
            Error
          </h1>
          <p className="text-gray-600 text-center mb-6">{error}</p>
          <button
            onClick={() => router.push("/auth/operator-signup")}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg"
          >
            Back to Signup
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-4">🧺</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Configure Your Services
          </h1>
          <p className="text-gray-600">
            Step 2 of 2: Select and customize your laundry services
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex justify-center gap-4 mb-8">
          {(["templates", "pricing", "complete"] as const).map((s, idx) => (
            <div key={s} className="flex items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                  step === s
                    ? "bg-blue-600 text-white"
                    : step > s || s === "complete"
                      ? "bg-green-600 text-white"
                      : "bg-gray-300 text-gray-700"
                }`}
              >
                {s === "complete" ? "✓" : idx + 1}
              </div>
              {idx < 2 && <div className="w-12 h-0.5 bg-gray-300"></div>}
            </div>
          ))}
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 max-w-2xl mx-auto">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {/* Success Alert */}
        {success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3 max-w-2xl mx-auto">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <p className="text-green-800 text-sm">{success}</p>
          </div>
        )}

        {/* Content */}
        {step === "templates" && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-lg p-8 max-w-2xl mx-auto">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Select Service Templates
              </h2>

              <div className="space-y-4 mb-8">
                {TEMPLATES.map((template) => (
                  <label
                    key={template.templateName}
                    className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg hover:border-blue-300 cursor-pointer transition"
                  >
                    <input
                      type="checkbox"
                      checked={selectedTemplates.includes(
                        template.templateName || "",
                      )}
                      onChange={() =>
                        handleTemplateSelect(template.templateName || "")
                      }
                      className="mt-1 w-5 h-5 text-blue-600 rounded"
                    />

                    <div className="flex-1">
                      <div className="flex items-start gap-3">
                        <span className="text-3xl">{template.icon}</span>
                        <div>
                          <h3 className="font-bold text-gray-900">
                            {template.name}
                          </h3>
                          <p className="text-gray-600 text-sm">
                            {template.description}
                          </p>
                          <div className="flex gap-4 mt-2 text-xs text-gray-500">
                            <span>💰 R{template.basePrice}</span>
                            <span>⏱️ {template.estimatedTime}h processing</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </label>
                ))}
              </div>

              {/* Custom Service Form */}
              <div className="border-t pt-8">
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  Add Custom Service (Optional)
                </h3>

                <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                  <input
                    type="text"
                    placeholder="Service name (e.g., Wedding Dress Cleaning)"
                    value={newCustomService.name || ""}
                    onChange={(e) =>
                      setNewCustomService({
                        ...newCustomService,
                        name: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />

                  <textarea
                    placeholder="Service description"
                    value={newCustomService.description || ""}
                    onChange={(e) =>
                      setNewCustomService({
                        ...newCustomService,
                        description: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    rows={2}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <input
                      type="number"
                      placeholder="Price (R)"
                      value={newCustomService.basePrice || ""}
                      onChange={(e) =>
                        setNewCustomService({
                          ...newCustomService,
                          basePrice: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />

                    <input
                      type="number"
                      placeholder="Processing time (hours)"
                      value={newCustomService.estimatedTime || ""}
                      onChange={(e) =>
                        setNewCustomService({
                          ...newCustomService,
                          estimatedTime: parseInt(e.target.value) || 48,
                        })
                      }
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleAddCustomService}
                    className="w-full bg-blue-100 hover:bg-blue-200 text-blue-700 font-semibold py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition"
                  >
                    <Plus size={18} />
                    Add Custom Service
                  </button>
                </div>

                {/* Custom Services List */}
                {customServices.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {customServices.map((service, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg"
                      >
                        <div>
                          <p className="font-semibold text-gray-900">
                            {service.name}
                          </p>
                          <p className="text-xs text-gray-600">
                            R{service.basePrice} • {service.estimatedTime}h
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomService(idx)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 mt-8">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold py-2 px-4 rounded-lg transition"
                >
                  Back
                </button>

                <button
                  type="button"
                  onClick={() => setStep("pricing")}
                  disabled={getSelectedTemplateCount() === 0 || loading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-2 px-4 rounded-lg transition flex items-center justify-center gap-2"
                >
                  {loading && <Loader className="w-4 h-4 animate-spin" />}
                  Next: Review & Finalize
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Review & Setup */}
        {step === "pricing" && (
          <div className="bg-white rounded-lg shadow-lg p-8 max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Review & Finalize
            </h2>

            <div className="space-y-4 mb-8">
              <h3 className="font-bold text-gray-900">Selected Services:</h3>

              {selectedTemplates.map((templateName) => {
                const template = TEMPLATES.find(
                  (t) => t.templateName === templateName,
                );
                return (
                  template && (
                    <div
                      key={templateName}
                      className="flex items-center justify-between p-4 bg-blue-50 border border-blue-200 rounded-lg"
                    >
                      <div>
                        <p className="font-semibold text-gray-900">
                          {template.icon} {template.name}
                        </p>
                        <p className="text-xs text-gray-600">
                          {template.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-900">
                          R{template.basePrice}
                        </p>
                        <p className="text-xs text-gray-600">
                          {template.estimatedTime}h
                        </p>
                      </div>
                    </div>
                  )
                );
              })}

              {customServices.map((service, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-4 bg-purple-50 border border-purple-200 rounded-lg"
                >
                  <div>
                    <p className="font-semibold text-gray-900">
                      {service.name}
                    </p>
                    <p className="text-xs text-gray-600">
                      {service.description}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">
                      R{service.basePrice}
                    </p>
                    <p className="text-xs text-gray-600">
                      {service.estimatedTime}h
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-8">
              <p className="text-sm text-gray-700">
                <CheckCircle className="inline w-4 h-4 text-green-600 mr-2" />
                You have configured{" "}
                <strong>{getSelectedTemplateCount()} services</strong>. You can
                edit these later in your dashboard.
              </p>
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setStep("templates")}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold py-2 px-4 rounded-lg transition"
              >
                Back
              </button>

              <button
                type="button"
                onClick={handleSetupServices}
                disabled={loading}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold py-2 px-4 rounded-lg transition flex items-center justify-center gap-2"
              >
                {loading && <Loader className="w-4 h-4 animate-spin" />}
                {loading ? "Setting up..." : "Complete Setup"}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Complete */}
        {step === "complete" && (
          <div className="bg-white rounded-lg shadow-lg p-8 max-w-md mx-auto text-center">
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Setup Complete!
            </h2>
            <p className="text-gray-600 mb-6">
              Your services have been configured successfully. Redirecting to
              your dashboard...
            </p>
            <button
              onClick={() => router.push("/dashboard")}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg"
            >
              Go to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SetupServices() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-700">
          Loading service setup...
        </div>
      }
    >
      <SetupServicesContent />
    </Suspense>
  );
}
