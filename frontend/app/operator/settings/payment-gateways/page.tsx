"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle, CreditCard, Loader2 } from "lucide-react";
import PayFastForm, { PayFastFormValue } from "./components/PayFastForm";
import VodaPayForm, { VodaPayFormValue } from "./components/VodaPayForm";

interface GatewayConfigResponse {
  payfast: PayFastFormValue;
  vodapay: VodaPayFormValue;
}

const emptyPayFast: PayFastFormValue = {
  merchantId: "",
  merchantKey: "",
  passphrase: "",
  mode: "test",
  enabled: false,
};

const emptyVodaPay: VodaPayFormValue = {
  apiKey: "",
  apiSecret: "",
  merchantId: "",
  mode: "test",
  enabled: false,
};

export default function PaymentGatewaySettingsPage() {
  const router = useRouter();
  const [operatorId, setOperatorId] = useState<string | null>(null);
  const [token, setToken] = useState<string>("");
  const [payfast, setPayfast] = useState<PayFastFormValue>(emptyPayFast);
  const [vodapay, setVodapay] = useState<VodaPayFormValue>(emptyVodaPay);
  const [loading, setLoading] = useState(true);
  const [savingGateway, setSavingGateway] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    const authToken = localStorage.getItem("token") || "";
    if (!userStr) {
      router.push("/login");
      return;
    }

    const user = JSON.parse(userStr);
    if (!user?.id) {
      router.push("/login");
      return;
    }

    setOperatorId(user.id);
    setToken(authToken);
  }, [router]);

  useEffect(() => {
    if (!operatorId) return;

    const loadConfig = async () => {
      setLoading(true);
      setMessage(null);

      try {
        const res = await fetch(
          `/api/payment-gateways/operators/${operatorId}`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          },
        );
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(
            payload?.message || "Failed to load payment settings",
          );
        }

        const data = payload?.data as GatewayConfigResponse;
        setPayfast(data?.payfast || emptyPayFast);
        setVodapay(data?.vodapay || emptyVodaPay);
      } catch (error) {
        setMessage({
          type: "error",
          text:
            error instanceof Error
              ? error.message
              : "Failed to load payment settings",
        });
      } finally {
        setLoading(false);
      }
    };

    loadConfig();
  }, [operatorId, token]);

  const saveGateway = async (
    gateway: "PAYFAST" | "VODAPAY",
    body: PayFastFormValue | VodaPayFormValue,
  ) => {
    if (!operatorId) return;

    setSavingGateway(gateway);
    setMessage(null);

    try {
      const res = await fetch(
        `/api/payment-gateways/operators/${operatorId}/${gateway}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(body),
        },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.message || `Failed to save ${gateway}`);
      }

      const data = payload?.data as GatewayConfigResponse;
      setPayfast(data?.payfast || emptyPayFast);
      setVodapay(data?.vodapay || emptyVodaPay);
      setMessage({
        type: "success",
        text: `${gateway} settings updated successfully`,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error ? error.message : `Failed to save ${gateway}`,
      });
    } finally {
      setSavingGateway(null);
    }
  };

  const testGateway = async (gateway: "PAYFAST" | "VODAPAY") => {
    if (!operatorId) return;

    setSavingGateway(`${gateway}-test`);
    setMessage(null);

    try {
      const res = await fetch(
        `/api/payment-gateways/operators/${operatorId}/${gateway}/test`,
        {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        },
      );
      const payload = await res.json();
      if (!res.ok || !payload?.data?.ok) {
        throw new Error(
          payload?.data?.message ||
            payload?.message ||
            `Failed to test ${gateway}`,
        );
      }

      setMessage({
        type: "success",
        text: payload.data.message,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error ? error.message : `Failed to test ${gateway}`,
      });
    } finally {
      setSavingGateway(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#eff6ff,_#ffffff_55%)] flex items-center justify-center">
        <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <span className="text-sm font-medium text-gray-700">
            Loading payment gateway settings...
          </span>
        </div>
      </div>
    );
  }

  const busy = Boolean(savingGateway);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#eff6ff,_#ffffff_55%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
              Operator Settings
            </p>
            <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-gray-900">
              <CreditCard className="h-8 w-8 text-blue-600" />
              Payment Gateways
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-600">
              Configure the gateway credentials your business uses at checkout.
              VodaPay settings entered here now drive the live initiate,
              callback, and webhook flow.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/operator/settings/profile"
              className="inline-flex items-center justify-center rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Business Profile
            </Link>
            <Link
              href="/operator/settings/payment-gateways"
              className="inline-flex items-center justify-center rounded-lg border border-blue-600 bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Payment Gateways
            </Link>
            <Link
              href="/operator/settings/sage-accounting"
              className="inline-flex items-center justify-center rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Sage Settings
            </Link>
          </div>
        </div>

        {message && (
          <div
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${
              message.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
            )}
            <p className="text-sm font-medium">{message.text}</p>
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-2">
          <PayFastForm
            value={payfast}
            loading={busy}
            onChange={setPayfast}
            onSave={() => saveGateway("PAYFAST", payfast)}
            onTest={() => testGateway("PAYFAST")}
          />
          <VodaPayForm
            value={vodapay}
            loading={busy}
            onChange={setVodapay}
            onSave={() => saveGateway("VODAPAY", vodapay)}
            onTest={() => testGateway("VODAPAY")}
          />
        </div>
      </div>
    </div>
  );
}
