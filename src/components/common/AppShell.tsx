"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/common/Sidebar";
import Header, { type HeaderUser } from "@/components/common/Header";

interface AppShellProps {
  children: ReactNode;
}

/**
 * Shared responsive dashboard shell (Sidebar + Sticky Header + Auth session sync).
 */
export default function AppShell({ children }: AppShellProps) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<HeaderUser | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        const result = await res.json().catch(() => null);
        if (active && res.ok && result?.success) {
          setUser(result.data);
        }
      } catch {
        // Ignore network errors while rendering shell
      }
    }

    loadSession();
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-900">
      <Suspense
        fallback={
          <aside className="hidden w-64 shrink-0 border-r border-gray-200 bg-white lg:block" />
        }
      >
        <Sidebar
          isOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          onLogout={handleLogout}
        />
      </Suspense>

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenSidebar={() => setMobileMenuOpen(true)}
          user={user}
          onLogout={handleLogout}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
