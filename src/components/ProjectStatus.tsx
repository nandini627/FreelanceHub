
"use client";

import { useEffect, useState } from "react";

const statusConfig = [
  { name: "Planning", color: "bg-purple-500" },
  { name: "In Progress", color: "bg-blue-500" },
  { name: "On Hold", color: "bg-orange-500" },
  { name: "Completed", color: "bg-green-500" },
  { name: "Cancelled", color: "bg-red-500" },
];

interface Project {
  _id: string;
  status: string;
}

export default function ProjectStatus() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await fetch("/api/projects");
        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load projects");
        }

        setProjects(result.data || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const totalProjects = projects.length;

  const projectStatuses = statusConfig.map((status) => {
    const count = projects.filter(
      (project) => project.status === status.name
    ).length;

    const percentage =
      totalProjects > 0
        ? Math.round((count / totalProjects) * 100)
        : 0;

    return {
      ...status,
      count,
      percentage,
    };
  });

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h2 className="text-lg font-semibold text-gray-900">
        Project Status Overview
      </h2>

      <p className="text-sm text-gray-500 mt-1 mb-6">
        Track the distribution of your projects
      </p>

      {loading ? (
        <p className="text-sm text-gray-500 py-6">
          Loading project status...
        </p>
      ) : error ? (
        <p className="text-sm text-red-500 py-6">{error}</p>
      ) : (
        <>
          <div className="space-y-5">
            {projectStatuses.map((status) => (
              <div key={status.name}>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">
                    {status.name}
                  </span>

                  <span className="text-sm font-medium text-gray-900">
                    {status.count} ({status.percentage}%)
                  </span>
                </div>

                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${status.color} rounded-full transition-all duration-500`}
                    style={{ width: `${status.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100 flex justify-between">
            <span className="text-sm text-gray-500">
              Total Projects
            </span>

            <span className="font-semibold text-gray-900">
              {totalProjects}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
