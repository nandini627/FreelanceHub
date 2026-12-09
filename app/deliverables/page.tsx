
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  FileText,
  ExternalLink,
  CalendarDays,
} from "lucide-react";

import AppShell from "@/frontend/components/AppShell";
import BackButton from "@/frontend/components/BackButton";

interface Project {
  _id: string;
  title: string;
}

interface Deliverable {
  _id: string;
  title: string;
  description: string;
  project: Project;
  submissionDate: string;
  fileUrl: string;
  status: string;
}

const statuses = [
  "Pending",
  "Submitted",
  "Approved",
  "Revision Required",
];

const emptyForm = {
  title: "",
  description: "",
  project: "",
  submissionDate: "",
  fileUrl: "",
  status: "Pending",
};

function formatDate(date: string) {
  if (!date) return "Not set";

  const [year, month, day] = date.split("T")[0].split("-");
  return `${day}/${month}/${year}`;
}

function statusStyle(status: string) {
  switch (status) {
    case "Approved":
      return "bg-green-100 text-green-700";
    case "Submitted":
      return "bg-blue-100 text-blue-700";
    case "Revision Required":
      return "bg-red-100 text-red-700";
    default:
      return "bg-yellow-100 text-yellow-700";
  }
}

export default function DeliverablesPage() {
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [deliverableResponse, projectResponse] = await Promise.all([
          fetch("/api/deliverables"),
          fetch("/api/projects"),
        ]);

        const deliverableResult = await deliverableResponse.json().catch(() => null);
        const projectResult = await projectResponse.json().catch(() => null);

        if (!deliverableResponse.ok || !deliverableResult?.success) {
          throw new Error(
            deliverableResult?.message || "Failed to load deliverables"
          );
        }

        if (!projectResponse.ok || !projectResult?.success) {
          throw new Error(
            projectResult?.message || "Failed to load projects"
          );
        }

        if (active) {
          setDeliverables(deliverableResult.data || []);
          setProjects(projectResult.data || []);
        }
      } catch (err) {
        console.error("Fetch error:", err);
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load data"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, []);

  // Form input handler
  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // Open form for new deliverable
  function handleAdd() {
    setEditingId(null);
    setFormData({
      ...emptyForm,
      project: projects[0]?._id || "",
    });
    setFormError("");
    setShowForm(true);
  }

  // Open form for editing
  function handleEdit(item: Deliverable) {
    setEditingId(item._id);

    setFormData({
      title: item.title,
      description: item.description || "",
      project: item.project?._id || "",
      submissionDate: item.submissionDate.split("T")[0],
      fileUrl: item.fileUrl || "",
      status: item.status,
    });

    setFormError("");
    setShowForm(true);
  }

  // Close and reset form
  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setFormData({ ...emptyForm });
    setFormError("");
  }

  // Create or update deliverable
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setFormError("");

    try {
      const url = editingId
        ? `/api/deliverables/${editingId}`
        : "/api/deliverables";

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to save deliverable");
      }

      if (editingId) {
        setDeliverables((prev) =>
          prev.map((item) =>
            item._id === editingId ? result.data : item
          )
        );
      } else {
        setDeliverables((prev) => [result.data, ...prev]);
      }

      closeForm();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete deliverable
  async function handleDelete(id: string) {
    if (!window.confirm("Are you sure you want to delete this deliverable?")) {
      return;
    }

    try {
      setError("");
      const response = await fetch(`/api/deliverables/${id}`, {
        method: "DELETE",
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to delete deliverable");
      }

      setDeliverables((prev) =>
        prev.filter((item) => item._id !== id)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete deliverable"
      );
    }
  }

  // Filter deliverables
  const filteredDeliverables = useMemo(() => {
    return deliverables.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.project?.title?.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All Status" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [deliverables, search, statusFilter]);

  // Dashboard statistics
  const stats = [
    { label: "Total Deliverables", value: deliverables.length },
    {
      label: "Pending",
      value: deliverables.filter((d) => d.status === "Pending").length,
    },
    {
      label: "Submitted",
      value: deliverables.filter((d) => d.status === "Submitted").length,
    },
    {
      label: "Approved",
      value: deliverables.filter((d) => d.status === "Approved").length,
    },
    {
      label: "Revision Required",
      value: deliverables.filter(
        (d) => d.status === "Revision Required"
      ).length,
    },
  ];

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600";

  return (
    <AppShell>
      {/* Back button */}
      <div className="mb-4">
        <BackButton fallbackHref="/" />
      </div>

      {/* Page heading */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Deliverables
          </h1>
          <p className="mt-1 text-gray-500">
            Manage project files, submissions and client approvals.
          </p>
        </div>

        <button
          onClick={handleAdd}
          disabled={projects.length === 0}
          className="flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={18} />
          Add Deliverable
        </button>
      </div>

      {/* Statistics */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">{stat.label}</p>
            <h2 className="mt-2 text-2xl font-bold text-gray-900">
              {stat.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Page Error */}
      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Create/Edit form */}
      {showForm && (
        <div className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">
              {editingId ? "Edit Deliverable" : "Create Deliverable"}
            </h2>

            <button onClick={closeForm} aria-label="Close form">
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Deliverable Title
                </label>
                <input
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  placeholder="e.g. Homepage Design"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Project
                </label>
                <select
                  name="project"
                  value={formData.project}
                  onChange={handleChange}
                  required
                  className={inputClass}
                >
                  <option value="">Select Project</option>
                  {projects.map((project) => (
                    <option key={project._id} value={project._id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Submission Date
                </label>
                <input
                  type="date"
                  name="submissionDate"
                  value={formData.submissionDate}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                File URL
              </label>
              <input
                type="url"
                name="fileUrl"
                value={formData.fileUrl}
                onChange={handleChange}
                placeholder="https://drive.google.com/..."
                className={inputClass}
              />
              <p className="mt-1 text-xs text-gray-400">
                Paste a Google Drive, Dropbox or other file-sharing link.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={3}
                placeholder="Describe this deliverable..."
                className={inputClass}
              />
            </div>

            {formError && (
              <p className="text-sm text-red-600">{formError}</p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-green-600 px-5 py-2 text-white hover:bg-green-700 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Deliverable"
                  : "Create Deliverable"}
              </button>

              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg border px-5 py-2 text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search and filter */}
      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search deliverables or projects..."
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-600"
        >
          <option>All Status</option>
          {statuses.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </div>

      {/* Deliverables table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b px-5 py-4">
          <h2 className="font-semibold text-gray-800">
            All Deliverables ({filteredDeliverables.length})
          </h2>
        </div>

        {loading ? (
          <p className="p-8 text-center text-gray-500">
            Loading deliverables...
          </p>
        ) : filteredDeliverables.length === 0 ? (
          <div className="p-12 text-center">
            <FileText
              size={36}
              className="mx-auto mb-3 text-gray-300"
            />
            <p className="font-medium text-gray-700">
              No deliverables found
            </p>
            <p className="mt-1 text-sm text-gray-400">
              Add a deliverable or change your search filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50 text-sm text-gray-600">
                <tr>
                  <th className="px-5 py-4">Deliverable</th>
                  <th className="px-5 py-4">Project</th>
                  <th className="px-5 py-4">Submission Date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">File</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredDeliverables.map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-800">
                        {item.title}
                      </p>
                      <p className="mt-1 max-w-xs truncate text-sm text-gray-500">
                        {item.description}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {item.project?._id ? (
                        <Link
                          href={`/projects/${item.project._id}`}
                          className="font-medium text-gray-800 hover:text-green-700"
                        >
                          {item.project.title}
                        </Link>
                      ) : (
                        "Unknown project"
                      )}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      <span className="flex items-center gap-2">
                        <CalendarDays size={15} />
                        {formatDate(item.submissionDate)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle(item.status)}`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {item.fileUrl ? (
                        <a
                          href={item.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline"
                        >
                          Open File
                          <ExternalLink size={14} />
                        </a>
                      ) : (
                        <span className="text-sm text-gray-400">
                          No file
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(item)}
                          aria-label="Edit deliverable"
                          className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(item._id)}
                          aria-label="Delete deliverable"
                          className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
