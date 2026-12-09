"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Briefcase,
  FolderKanban,
  CircleCheck,
  IndianRupee,
  Wallet,
  Receipt,
  CheckSquare,
} from "lucide-react";

import AppShell from "@/frontend/components/AppShell";
import BackButton from "@/frontend/components/BackButton";

interface DashboardSummary {
  totalClients: number;
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  totalBudget: number;
  totalReceived: number;
  outstanding: number;
}

interface Project {
  _id: string;
  status: string;
}

interface Task {
  _id: string;
  status: "To Do" | "In Progress" | "Completed";
  dueDate: string;
}

const statusConfig = [
  { name: "Planning", color: "bg-purple-500" },
  { name: "In Progress", color: "bg-blue-500" },
  { name: "On Hold", color: "bg-orange-500" },
  { name: "Completed", color: "bg-green-500" },
  { name: "Cancelled", color: "bg-red-500" },
];

export default function ReportsPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [todayStartMs, setTodayStartMs] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadReports() {
      try {
        const [dashRes, projectsRes, tasksRes] = await Promise.all([
          fetch("/api/dashboard"),
          fetch("/api/projects"),
          fetch("/api/tasks"),
        ]);

        const [dashResult, projectsResult, tasksResult] = await Promise.all([
          dashRes.json().catch(() => null),
          projectsRes.json().catch(() => null),
          tasksRes.json().catch(() => null),
        ]);

        if (!dashRes.ok || !dashResult?.success) {
          throw new Error(dashResult?.message || "Failed to load report summary");
        }
        if (!projectsRes.ok || !projectsResult?.success) {
          throw new Error(projectsResult?.message || "Failed to load projects");
        }
        if (!tasksRes.ok || !tasksResult?.success) {
          throw new Error(tasksResult?.message || "Failed to load tasks");
        }

        if (active) {
          setSummary(dashResult.data);
          setProjects(projectsResult.data || []);
          setTasks(tasksResult.data || []);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          setTodayStartMs(today.getTime());
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load reports."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadReports();
    return () => {
      active = false;
    };
  }, []);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  const taskStats = useMemo(() => {
    const total = tasks.length;
    const todo = tasks.filter((t) => t.status === "To Do").length;
    const inProgress = tasks.filter((t) => t.status === "In Progress").length;
    const completed = tasks.filter((t) => t.status === "Completed").length;

    const overdue = tasks.filter((t) => {
      if (todayStartMs === null || t.status === "Completed" || !t.dueDate) {
        return false;
      }
      const due = new Date(`${t.dueDate.split("T")[0]}T00:00:00`);
      return !Number.isNaN(due.getTime()) && due.getTime() < todayStartMs;
    }).length;

    const completionRate =
      total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, todo, inProgress, completed, overdue, completionRate };
  }, [tasks, todayStartMs]);

  const projectDistribution = useMemo(() => {
    const total = projects.length;
    return statusConfig.map((item) => {
      const count = projects.filter((p) => p.status === item.name).length;
      const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
      return { ...item, count, percentage };
    });
  }, [projects]);

  const overviewCards = [
    {
      label: "Total Clients",
      value: summary?.totalClients ?? 0,
      icon: Users,
      iconClass: "bg-blue-50 text-blue-600",
    },
    {
      label: "Total Projects",
      value: summary?.totalProjects ?? 0,
      icon: Briefcase,
      iconClass: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Active Projects",
      value: summary?.activeProjects ?? 0,
      icon: FolderKanban,
      iconClass: "bg-green-50 text-green-600",
    },
    {
      label: "Completed Projects",
      value: summary?.completedProjects ?? 0,
      icon: CircleCheck,
      iconClass: "bg-purple-50 text-purple-600",
    },
    {
      label: "Total Project Budget",
      value: summary ? formatCurrency(summary.totalBudget) : "₹0",
      icon: IndianRupee,
      iconClass: "bg-teal-50 text-teal-600",
    },
    {
      label: "Total Payments Received",
      value: summary ? formatCurrency(summary.totalReceived) : "₹0",
      icon: Wallet,
      iconClass: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Outstanding Payments",
      value: summary ? formatCurrency(summary.outstanding) : "₹0",
      icon: Receipt,
      iconClass: "bg-orange-50 text-orange-600",
    },
    {
      label: "Task Completion Rate",
      value: `${taskStats.completionRate}%`,
      icon: CheckSquare,
      iconClass: "bg-green-50 text-green-700",
    },
  ];

  return (
    <AppShell>
      {/* Back Button */}
      <div className="mb-4">
        <BackButton fallbackHref="/" />
      </div>

      {/* Heading */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="mt-2 text-sm text-gray-500">
          Business overview across clients, projects, tasks, and payments.
        </p>
      </div>

      {loading && (
        <p className="mb-4 text-sm text-gray-500">Loading report data...</p>
      )}

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {overviewCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  {card.label}
                </p>
                <div className={`rounded-lg p-2 ${card.iconClass}`}>
                  <Icon size={20} />
                </div>
              </div>
              <p className="mt-4 text-2xl font-bold text-gray-900">
                {loading ? "..." : card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Breakdown Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project Status Distribution */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">
            Project Status Distribution
          </h2>
          <p className="mt-1 mb-6 text-sm text-gray-500">
            Count and share of projects by current status
          </p>

          <div className="space-y-5">
            {projectDistribution.map((status) => (
              <div key={status.name}>
                <div className="flex justify-between mb-2 text-sm">
                  <span className="text-gray-700">{status.name}</span>
                  <span className="font-medium text-gray-900">
                    {status.count} ({status.percentage}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${status.color}`}
                    style={{ width: `${status.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-between border-t border-gray-100 pt-4 text-sm">
            <span className="text-gray-500">Total Projects</span>
            <span className="font-semibold text-gray-900">
              {projects.length}
            </span>
          </div>
        </div>

        {/* Task Completion Statistics */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">
            Task Completion Statistics
          </h2>
          <p className="mt-1 mb-6 text-sm text-gray-500">
            Breakdown of task progress across all projects
          </p>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Total Tasks</p>
              <p className="mt-1 text-xl font-bold text-gray-900">
                {taskStats.total}
              </p>
            </div>

            <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Completed</p>
              <p className="mt-1 text-xl font-bold text-green-700">
                {taskStats.completed}
              </p>
            </div>

            <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs text-gray-500">In Progress</p>
              <p className="mt-1 text-xl font-bold text-blue-700">
                {taskStats.inProgress}
              </p>
            </div>

            <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs text-gray-500">To Do</p>
              <p className="mt-1 text-xl font-bold text-gray-800">
                {taskStats.todo}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2 text-sm">
              <span className="font-medium text-gray-700">
                Overall Completion Rate
              </span>
              <span className="font-bold text-green-700">
                {taskStats.completionRate}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-green-600"
                style={{ width: `${taskStats.completionRate}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-red-600 font-medium">
              {taskStats.overdue} overdue task
              {taskStats.overdue === 1 ? "" : "s"}
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
