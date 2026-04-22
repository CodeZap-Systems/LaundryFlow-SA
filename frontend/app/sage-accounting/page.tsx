"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SageAccountingRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/operator/settings/sage-accounting");
  }, [router]);

  return (
    <div className="p-6 text-gray-600">Redirecting to Sage Accounting...</div>
  );
}
