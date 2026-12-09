
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Project {
  _id: string;
  title: string;
  client: {
    name: string;
    company?: string;
  } | string;
  status: string;
  priority: string;
  deadline: string;
  budget: number;
  createdAt?: string;
}

export default function ProjectTable() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch projects from the API
  useEffect(() => {
    async function fetchProjects() {
      try {
        const response = await fetch("/api/projects");
        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to fetch projects");
        }

        // Display the five most recently created projects
        const recentProjects = [...(result.data || [])]
          .sort(
            (a: Project, b: Project) =>
              new Date(b.createdAt || b.deadline).getTime() -
              new Date(a.createdAt || a.deadline).getTime()
          )
          .slice(0, 5);

        setProjects(recentProjects);
      } catch (err) {
        console.error("Projects error:", err);
        setError(
          err instanceof Error ? err.message : "Unable to load recent projects."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchProjects();
  }, []);

  // Format Indian currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Format deadline
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Status colors
  const getStatusStyle = (status: string) => {
    switch (status) {
      case "Completed":
        return "bg-green-100 text-green-700";
      case "In Progress":
        return "bg-blue-100 text-blue-700";
      case "Planning":
        return "bg-purple-100 text-purple-700";
      case "On Hold":
        return "bg-orange-100 text-orange-700";
      case "Cancelled":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Priority colors
  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case "High":
        return "text-red-600";
      case "Medium":
        return "text-orange-600";
      case "Low":
        return "text-green-600";
      default:
        return "text-gray-600";
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl mt-8">

      {/* Section Header */}
      <div className="flex items-center justify-between p-5 border-b border-gray-200">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Recent Projects
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Track your latest project activities
          </p>
        </div>

        <Link
          href="/projects"
          className="text-sm font-medium text-green-700 hover:text-green-800"
        >
          View All
        </Link>
      </div>

      {/* Loading */}
      {loading && (
        <p className="p-6 text-sm text-gray-500">
          Loading projects...
        </p>
      )}

      {/* Error */}
      {!loading && error && (
        <p className="p-6 text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Empty State */}
      {!loading && !error && projects.length === 0 && (
        <div className="p-8 text-center">
          <p className="text-gray-600 font-medium">
            No projects found.
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Create your first project to see it here.
          </p>
        </div>
      )}

      {/* Project Table */}
      {!loading && !error && projects.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left">

            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-4">Project</th>
                <th className="px-5 py-4">Client</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Priority</th>
                <th className="px-5 py-4">Deadline</th>
                <th className="px-5 py-4">Budget</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {projects.map((project) => {
                const clientName =
                  typeof project.client === "object"
                    ? project.client?.name || "Unknown client"
                    : "Client details unavailable";

                return (
                  <tr key={project._id} className="hover:bg-gray-50">

                    <td className="px-5 py-4">
                      <Link
                        href={`/projects/${project._id}`}
                        className="font-medium text-sm text-gray-900 hover:text-green-700"
                      >
                        {project.title}
                      </Link>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {clientName}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`text-xs font-medium px-3 py-1 rounded-full ${getStatusStyle(
                          project.status
                        )}`}
                      >
                        {project.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`text-sm font-medium ${getPriorityStyle(
                          project.priority
                        )}`}
                      >
                        {project.priority}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600 whitespace-nowrap">
                      {formatDate(project.deadline)}
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-gray-900 whitespace-nowrap">
                      {formatCurrency(project.budget)}
                    </td>

                  </tr>
                );
              })}
            </tbody>

          </table>
        </div>
      )}
    </div>
  );
}
