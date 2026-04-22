"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ProfileRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/operator/settings/profile");
  }, [router]);

  return <div className="p-6 text-gray-600">Redirecting to Profile...</div>;
}
