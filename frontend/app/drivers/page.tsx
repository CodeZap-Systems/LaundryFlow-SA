"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DriversRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/operator/drivers");
  }, [router]);

  return <div className="p-6 text-gray-600">Redirecting to Drivers...</div>;
}
