
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Task {
  _id: string;
  title: string;
  dueDate: string;
  priority: "Low" | "Medium" | "High";
  status: string;
  project:
    | {
        _id: string;
        title: string;
      }
    | string
    | null;
}

export default function UpcomingDeadlines() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [todayStartMs, setTodayStartMs] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch tasks from MongoDB
  useEffect(() => {
    async function fetchTasks() {
      try {
        const response = await fetch("/api/tasks");
        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to fetch tasks");
        }

        // Remove completed tasks and sort by nearest deadline
        const upcomingTasks = (result.data || [])
          .filter((task: Task) => task.status !== "Completed")
          .sort(
            (a: Task, b: Task) =>
              new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
          )
          .slice(0, 5);

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        setTodayStartMs(today.getTime());
        setTasks(upcomingTasks);
      } catch (err) {
        console.error("Deadline error:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load upcoming deadlines."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchTasks();
  }, []);

  // Format deadline
  const formatDate = (date: string) => {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "Invalid date";
    return parsed.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Calculate remaining days
  const getDaysLeft = (date: string) => {
    const deadline = new Date(date);
    if (todayStartMs === null || Number.isNaN(deadline.getTime())) {
      return { label: "Date not set", overdue: false };
    }

    deadline.setHours(0, 0, 0, 0);

    const difference = deadline.getTime() - todayStartMs;
    const days = Math.round(difference / (1000 * 60 * 60 * 24));

    if (days < 0) {
      return {
        label: `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`,
        overdue: true,
      };
    }

    if (days === 0) {
      return { label: "Due today", overdue: false };
    }

    return {
      label: `${days} day${days === 1 ? "" : "s"} left`,
      overdue: false,
    };
  };

  // Priority colors
  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-700";
      case "Medium":
        return "bg-yellow-100 text-yellow-700";
      case "Low":
        return "bg-green-100 text-green-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl mt-8">
      {/* Header */}
      <div className="flex items-center justify-between p-5 border-b border-gray-200">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Upcoming Deadlines
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Keep track of your upcoming tasks
          </p>
        </div>

        <Link
          href="/tasks"
          className="text-sm font-medium text-green-700 hover:text-green-800"
        >
          View All
        </Link>
      </div>

      {/* Loading */}
      {loading && (
        <p className="p-6 text-sm text-gray-500">Loading deadlines...</p>
      )}

      {/* Error */}
      {!loading && error && (
        <p className="p-6 text-sm text-red-600">{error}</p>
      )}

      {/* Empty State */}
      {!loading && !error && tasks.length === 0 && (
        <div className="p-8 text-center">
          <p className="text-gray-600 font-medium">No pending deadlines.</p>

          <p className="text-sm text-gray-500 mt-1">
            Your upcoming tasks will appear here.
          </p>
        </div>
      )}

      {/* Task List */}
      {!loading &&
        !error &&
        tasks.map((item) => {
          const projectObj =
            item.project && typeof item.project === "object"
              ? item.project
              : null;
          const projectName =
            projectObj?.title || "Project details unavailable";

          const daysInfo = getDaysLeft(item.dueDate);

          return (
            <div
              key={item._id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-5 border-b border-gray-100 last:border-0 hover:bg-gray-50"
            >
              <div>
                <h3 className="text-sm font-medium text-gray-900">
                  {item.title}
                </h3>

                {projectObj?._id ? (
                  <Link
                    href={`/projects/${projectObj._id}`}
                    className="inline-block text-sm text-gray-500 hover:text-green-700 mt-1"
                  >
                    {projectName}
                  </Link>
                ) : (
                  <p className="text-sm text-gray-500 mt-1">{projectName}</p>
                )}

                <p className="text-xs text-gray-400 mt-1">
                  Due: {formatDate(item.dueDate)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {daysInfo.overdue && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-red-100 text-red-700">
                    Overdue
                  </span>
                )}

                <span
                  className={`text-xs font-medium px-3 py-1 rounded-full ${getPriorityStyle(
                    item.priority
                  )}`}
                >
                  {item.priority}
                </span>

                <span
                  className={`text-xs whitespace-nowrap font-medium ${
                    daysInfo.overdue ? "text-red-600" : "text-gray-500"
                  }`}
                >
                  {daysInfo.label}
                </span>
              </div>
            </div>
          );
        })}
    </div>
  );
}
