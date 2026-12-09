"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Bell, Plus, Menu, LogOut } from "lucide-react";

export interface HeaderUser {
  _id: string;
  name: string;
  email: string;
  businessName?: string;
  title?: string;
}

interface HeaderProps {
  onOpenSidebar?: () => void;
  user?: HeaderUser | null;
  onLogout?: () => void;
}

export default function Header({ onOpenSidebar, user, onLogout }: HeaderProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/projects?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/projects");
    }
  };

  const initial = user?.name ? user.name.charAt(0).toUpperCase() : "F";
  const displayName = user?.name || "Freelancer";
  const displaySub = user?.businessName || user?.title || "Workspace";

  return (
    <header className="sticky top-0 z-30 flex h-16 sm:h-20 items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 sm:px-6 lg:px-8">
      {/* Left: Mobile Menu + Search Bar */}
      <div className="flex flex-1 items-center gap-3 min-w-0">
        {onOpenSidebar && (
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu"
            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
          >
            <Menu size={20} />
          </button>
        )}

        <form
          onSubmit={handleSearch}
          className="flex w-full max-w-xs sm:max-w-sm items-center gap-2.5 rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2 focus-within:border-green-600 focus-within:bg-white"
        >
          <Search size={18} className="shrink-0 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects..."
            aria-label="Search projects"
            className="w-full bg-transparent text-sm text-gray-900 placeholder:text-gray-400 outline-none"
          />
        </form>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* New Project */}
        <Link
          href="/projects?new=1"
          className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-3 sm:px-4 py-2 text-sm font-medium text-white transition hover:bg-green-700"
        >
          <Plus size={18} />
          <span className="hidden sm:inline">New Project</span>
        </Link>

        {/* Tasks / Deadlines shortcut */}
        <Link
          href="/tasks"
          title="View Tasks & Deadlines"
          aria-label="View Tasks and Deadlines"
          className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        >
          <Bell size={20} />
        </Link>

        {/* Profile */}
        <Link
          href="/settings"
          className="hidden sm:flex items-center gap-3 border-l border-gray-200 pl-4 hover:opacity-80"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 font-semibold text-green-700">
            {initial}
          </div>

          <div className="max-w-[140px]">
            <p className="text-sm font-semibold text-gray-800 truncate">
              {displayName}
            </p>
            <p className="text-xs text-gray-500 truncate">{displaySub}</p>
          </div>
        </Link>

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-2 text-xs font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
          >
            <LogOut size={16} />
            <span className="hidden md:inline">Logout</span>
          </button>
        )}
      </div>
    </header>
  );
}
