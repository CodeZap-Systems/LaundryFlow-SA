"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function InvoicesRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/operator/invoices");
  }, [router]);

  return <div className="p-6 text-gray-600">Redirecting to Invoices...</div>;
}
