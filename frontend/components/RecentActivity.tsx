"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FolderPlus,
  CheckCircle2,
  IndianRupee,
  Users,
  FileCheck2,
  Clock,
} from "lucide-react";

export interface ActivityItem {
  id: string;
  kind: "client" | "project" | "task" | "deliverable" | "payment";
  title: string;
  description: string;
  timestamp: string;
  href?: string;
}

interface RecentActivityProps {
  activities: ActivityItem[];
  loading: boolean;
  error?: string;
}

function formatRelativeTime(timestamp: string, nowMs: number | null) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";

  if (nowMs !== null) {
    const diffMs = nowMs - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min${diffMins === 1 ? "" : "s"} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getActivityMeta(kind: ActivityItem["kind"]) {
  switch (kind) {
    case "client":
      return { icon: Users, color: "bg-orange-100 text-orange-600" };
    case "project":
      return { icon: FolderPlus, color: "bg-blue-100 text-blue-600" };
    case "task":
      return { icon: CheckCircle2, color: "bg-green-100 text-green-600" };
    case "deliverable":
      return { icon: FileCheck2, color: "bg-teal-100 text-teal-600" };
    case "payment":
      return { icon: IndianRupee, color: "bg-purple-100 text-purple-600" };
    default:
      return { icon: Clock, color: "bg-gray-100 text-gray-600" };
  }
}

export default function RecentActivity({
  activities,
  loading,
  error,
}: RecentActivityProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setNowMs(Date.now()), 0);
    return () => clearTimeout(timer);
  }, [activities]);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>

      <p className="text-sm text-gray-500 mt-1 mb-6">
        Your latest updates from clients, projects, tasks, and payments
      </p>

      {loading ? (
        <p className="text-sm text-gray-500 py-6">Loading recent activity...</p>
      ) : error ? (
        <p className="text-sm text-red-600 py-6">{error}</p>
      ) : activities.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm font-medium text-gray-600">
            No recent activity yet.
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Add clients, projects, tasks, deliverables, or payments to see updates here.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {activities.map((activity) => {
            const { icon: Icon, color } = getActivityMeta(activity.kind);

            const content = (
              <div className="flex gap-3 group">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${color}`}
                >
                  <Icon size={18} />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-gray-900 group-hover:text-green-700 transition-colors">
                    {activity.title}
                  </h3>

                  <p className="text-sm text-gray-500 mt-0.5 truncate">
                    {activity.description}
                  </p>

                  <p className="text-xs text-gray-400 mt-1">
                    {formatRelativeTime(activity.timestamp, nowMs)}
                  </p>
                </div>
              </div>
            );

            return activity.href ? (
              <Link key={activity.id} href={activity.href} className="block">
                {content}
              </Link>
            ) : (
              <div key={activity.id}>{content}</div>
            );
          })}
        </div>
      )}
    </div>
  );
}
