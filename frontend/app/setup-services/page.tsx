"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SetupServicesRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/operator/setup-services");
  }, [router]);

  return (
    <div className="p-6 text-gray-600">Redirecting to Service Setup...</div>
  );
}
