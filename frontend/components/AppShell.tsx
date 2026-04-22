"use client";

import { usePathname } from "next/navigation";
import Sidebar from "@/components/Sidebar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideChrome =
    pathname === "/login" ||
    pathname === "/customer/login" ||
    pathname === "/auth/login";

  if (hideChrome) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-auto md:ml-60 ml-0 pt-16 md:pt-0">
        <div className="p-6 bg-white min-h-full">{children}</div>
      </main>
    </div>
  );
}
