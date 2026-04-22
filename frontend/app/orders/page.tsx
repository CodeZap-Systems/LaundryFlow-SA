"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function OrdersRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/operator/orders");
  }, [router]);

  return <div className="p-6 text-gray-600">Redirecting to Orders...</div>;
}
