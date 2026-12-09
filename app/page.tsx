"use client";

import { useEffect, useState } from "react";

import AppShell from "@/frontend/components/AppShell";
import BackButton from "@/frontend/components/BackButton";
import StatCard from "@/frontend/components/StatCard";
import ProjectTable from "@/frontend/components/ProjectTable";
import UpcomingDeadlines from "@/frontend/components/UpcomingDeadlines";
import ProjectStatus from "@/frontend/components/ProjectStatus";
import RecentActivity, { type ActivityItem } from "@/frontend/components/RecentActivity";

import {
  Users,
  Briefcase,
  FolderKanban,
  CircleCheck,
  IndianRupee,
  Wallet,
  Receipt,
} from "lucide-react";

// Dashboard API response type
interface DashboardData {
  totalClients: number;
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  totalBudget: number;
  totalReceived: number;
  outstanding: number;
  recentActivity?: ActivityItem[];
}

export default function Home() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch dashboard statistics
  useEffect(() => {
    async function fetchDashboard() {
      try {
        const response = await fetch("/api/dashboard");
        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to fetch dashboard data");
        }

        setDashboard(result.data);
      } catch (err) {
        console.error("Dashboard error:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dashboard statistics."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, []);

  // Format values in Indian currency
  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  // Dynamic dashboard cards (all 7 required metrics)
  const stats = [
    {
      title: "Total Clients",
      value: dashboard?.totalClients ?? 0,
      description: "Total registered clients",
      icon: Users,
      iconColor: "text-blue-600",
      iconBg: "bg-blue-50",
    },
    {
      title: "Total Projects",
      value: dashboard?.totalProjects ?? 0,
      description: "All tracked projects",
      icon: Briefcase,
      iconColor: "text-indigo-600",
      iconBg: "bg-indigo-50",
    },
    {
      title: "Active Projects",
      value: dashboard?.activeProjects ?? 0,
      description: "Currently in progress",
      icon: FolderKanban,
      iconColor: "text-green-600",
      iconBg: "bg-green-50",
    },
    {
      title: "Completed Projects",
      value: dashboard?.completedProjects ?? 0,
      description: "Successfully delivered",
      icon: CircleCheck,
      iconColor: "text-purple-600",
      iconBg: "bg-purple-50",
    },
    {
      title: "Total Budget",
      value: dashboard ? formatCurrency(dashboard.totalBudget) : "₹0",
      description: "Combined project value",
      icon: IndianRupee,
      iconColor: "text-teal-600",
      iconBg: "bg-teal-50",
    },
    {
      title: "Payments Received",
      value: dashboard ? formatCurrency(dashboard.totalReceived) : "₹0",
      description: "Total recorded payments",
      icon: Wallet,
      iconColor: "text-emerald-600",
      iconBg: "bg-emerald-50",
    },
    {
      title: "Outstanding Payments",
      value: dashboard ? formatCurrency(dashboard.outstanding) : "₹0",
      description: "Remaining project balances",
      icon: Receipt,
      iconColor: "text-orange-600",
      iconBg: "bg-orange-50",
    },
  ];

  return (
    <AppShell>
      {/* Back Button & Dashboard Heading */}
      <div className="mb-4">
        <BackButton fallbackHref="/" />
      </div>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

        <p className="text-gray-500 mt-2">
          Welcome back! Here&apos;s what&apos;s happening with your projects.
        </p>
      </div>

      {/* Loading and Error Messages */}
      {loading && (
        <p className="mb-4 text-sm text-gray-500">
          Loading dashboard statistics...
        </p>
      )}

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {stats.map((stat) => (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={loading ? "..." : stat.value}
            description={stat.description}
            icon={stat.icon}
            iconColor={stat.iconColor}
            iconBg={stat.iconBg}
          />
        ))}
      </div>

      {/* Recent Projects */}
      <ProjectTable />

      {/* Upcoming Deadlines */}
      <UpcomingDeadlines />

      {/* Dashboard Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <ProjectStatus />
        <RecentActivity
          activities={dashboard?.recentActivity ?? []}
          loading={loading}
          error={error}
        />
      </div>
    </AppShell>
  );
}
