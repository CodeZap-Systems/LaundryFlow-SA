"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/operator");
  }, [router]);

  return (
    <div className="p-6 text-gray-600">Redirecting to owner dashboard...</div>
  );
}
