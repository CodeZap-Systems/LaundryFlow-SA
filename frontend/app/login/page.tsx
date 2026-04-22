"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "@/lib/api";
import { AlertCircle, Loader } from "lucide-react";

const DEMO_USERS = {
  "+27210010000": {
    id: "demo-admin-1",
    name: "LaundryFlow Admin",
    phone: "+27210010000",
    email: "admin@laundryflow.local",
    role: "ADMIN",
    businessId: "demo-business-1",
  },
  "+27215550000": {
    id: "demo-customer-1",
    name: "LaundryFlow Customer",
    phone: "+27215550000",
    email: "customer@laundryflow.local",
    role: "CUSTOMER",
    businessId: "demo-business-1",
  },
  "+27217770000": {
    id: "demo-driver-1",
    name: "LaundryFlow Driver",
    phone: "+27217770000",
    email: "driver@laundryflow.local",
    role: "DRIVER",
    businessId: "demo-business-1",
  },
} as const;

function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("27")) return `+${digits}`;
  if (digits.startsWith("0")) return `+27${digits.slice(1)}`;
  return input.trim();
}

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loginWithDemoUser = (rawPhone: string) => {
    const normalizedPhone = normalizePhone(rawPhone) as keyof typeof DEMO_USERS;
    const demoUser = DEMO_USERS[normalizedPhone];

    if (!demoUser) {
      return false;
    }

    localStorage.setItem("user", JSON.stringify(demoUser));
    localStorage.setItem("laundryflow_token", "demo-token");
    localStorage.setItem("token", "demo-token");
    localStorage.setItem("businessId", demoUser.businessId);

    if (demoUser.role === "ADMIN") {
      router.push("/operator");
    } else if (demoUser.role === "DRIVER") {
      router.push("/driver/dashboard");
    } else {
      router.push("/customers/dashboard");
    }

    return true;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!phone || !password) {
        setError("Please fill in all fields");
        setLoading(false);
        return;
      }

      if (password === "password" && loginWithDemoUser(phone)) {
        return;
      }

      // Call the API login function
      const { token, user } = await login(phone, password);

      // Store user info in localStorage
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("laundryflow_token", token);

      // Redirect based on role
      if (user.role === "ADMIN") {
        router.push("/");
      } else if (user.role === "DRIVER") {
        router.push("/driver/dashboard");
      } else {
        router.push("/customers/dashboard");
      }
    } catch (err: unknown) {
      if (password === "password" && loginWithDemoUser(phone)) {
        return;
      }

      const message =
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        typeof (err as { response?: { data?: { message?: string } } }).response
          ?.data?.message === "string"
          ? (err as { response?: { data?: { message?: string } } }).response!
              .data!.message!
          : "Invalid credentials";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-lg shadow-xl p-8">
          {/* Logo */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900">🧺</h1>
            <h2 className="text-2xl font-bold text-gray-900 mt-3">
              LaundryFlow SA
            </h2>
            <p className="text-gray-600 mt-1">Laundry Pickup & Delivery</p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle
                  size={20}
                  className="text-red-600 flex-shrink-0 mt-0.5"
                />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* Phone Input */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+27 21 123 4567"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-900 placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                disabled={loading}
              />
            </div>

            {/* Password Input */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-900 placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                disabled={loading}
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold"
            >
              {loading && <Loader size={18} className="animate-spin" />}
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          {/* Demo Credentials */}
          <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm font-semibold text-blue-900 mb-2">
              Demo Credentials:
            </p>
            <div className="space-y-1 text-xs text-blue-800">
              <p>
                <strong>Admin:</strong> +27 21 001 0000 / password
              </p>
              <p>
                <strong>Customer:</strong> +27 21 555 0000 / password
              </p>
              <p>
                <strong>Driver:</strong> +27 21 777 0000 / password
              </p>
            </div>
            <p className="mt-3 text-xs text-blue-700">
              Demo login works locally even while the backend database is
              offline.
            </p>
          </div>

          {/* Footer */}
          <p className="text-center text-xs text-gray-600 mt-6">
            © 2026 LaundryFlow SA. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
