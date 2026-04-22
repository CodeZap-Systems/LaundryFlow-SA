"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PaymentGatewaysRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/operator/settings/payment-gateways");
  }, [router]);

  return (
    <div className="p-6 text-gray-600">Redirecting to Payment Gateways...</div>
  );
}
