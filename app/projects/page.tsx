
"use client";

import { useEffect, useState } from "react";
import AppShell from "@/frontend/components/AppShell";
import BackButton from "@/frontend/components/BackButton";
import {
  FolderKanban,
  Plus,
  X,
  Pencil,
  Trash2,
  Search,
} from "lucide-react";
import Link from "next/link";

// Client data
interface Client {
  _id: string;
  name: string;
  company?: string;
}

// Project data
interface Project {
  _id: string;
  title: string;
  description: string;
  client: Client;
  budget: number;
  startDate: string;
  deadline: string;
  status: string;
  priority: string;
}

const initialFormData = {
  title: "",
  description: "",
  client: "",
  budget: "",
  startDate: "",
  deadline: "",
  status: "Planning",
  priority: "Medium",
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [editingProjectId, setEditingProjectId] = useState<string | null>(
    null
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [formData, setFormData] = useState(initialFormData);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [clientResponse, projectResponse] = await Promise.all([
          fetch("/api/clients"),
          fetch("/api/projects"),
        ]);

        const clientResult = await clientResponse.json().catch(() => null);
        const projectResult = await projectResponse.json().catch(() => null);

        if (!clientResponse.ok || !clientResult?.success) {
          throw new Error(clientResult?.message || "Failed to load clients");
        }

        if (!projectResponse.ok || !projectResult?.success) {
          throw new Error(projectResult?.message || "Failed to load projects");
        }

        if (active) {
          setClients(clientResult.data || []);
          setProjects(projectResult.data || []);

          if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const q = params.get("search");
            const openNew = params.get("new");
            if (q) setSearch(q);
            if (openNew === "1") setShowForm(true);
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Something went wrong"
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

  // Update form fields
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

  // Reset and close form
  function closeForm() {
    setShowForm(false);
    setEditingProjectId(null);
    setFormData({ ...initialFormData });
    setFormError("");
  }

  // Open form for adding a project
  function handleAddProject() {
    setEditingProjectId(null);
    setFormData({ ...initialFormData });
    setFormError("");
    setShowForm(true);
  }

  // Open form with existing project details
  function handleEdit(project: Project) {
    setEditingProjectId(project._id);

    setFormData({
      title: project.title,
      description: project.description || "",
      client: project.client?._id || "",
      budget: String(project.budget),
      startDate: project.startDate.split("T")[0],
      deadline: project.deadline.split("T")[0],
      status: project.status,
      priority: project.priority,
    });

    setFormError("");
    setShowForm(true);
  }

  // Create or update project
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setFormError("");

    try {
      const response = await fetch(
        editingProjectId
          ? `/api/projects/${editingProjectId}`
          : "/api/projects",
        {
          method: editingProjectId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...formData,
            budget: Number(formData.budget),
          }),
        }
      );

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to save project");
      }

      if (editingProjectId) {
        // Replace the updated project
        setProjects((prev) =>
          prev.map((project) =>
            project._id === editingProjectId ? result.data : project
          )
        );
      } else {
        // Add the newly created project
        setProjects((prev) => [result.data, ...prev]);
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

  // Delete project
  async function handleDelete(projectId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to delete project");
      }

      setProjects((prev) =>
        prev.filter((project) => project._id !== projectId)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    }
  }

  const filteredProjects = projects.filter((project) => {
    const query = search.toLowerCase();
    const matchesSearch =
      project.title.toLowerCase().includes(query) ||
      (project.client?.name || "").toLowerCase().includes(query);
    const matchesStatus =
      statusFilter === "All" || project.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600";

  return (
    <AppShell>
      {/* Back Button & Page Heading */}
      <div className="mb-4">
        <BackButton fallbackHref="/" />
      </div>

      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Projects
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                Manage your projects, budgets, deadlines and progress.
              </p>
            </div>

            <button
              onClick={handleAddProject}
              className="flex items-center justify-center gap-2 rounded-lg bg-green-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-800"
            >
              <Plus size={18} />
              Add Project
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Search and Filter */}
          <div className="mb-6 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by project or client..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-600"
            >
              <option value="All">All Statuses</option>
              <option value="Planning">Planning</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          {/* Add / Edit Project Form */}
          {showForm && (
            <div className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">
                  {editingProjectId ? "Edit Project" : "Create New Project"}
                </h2>

                <button
                  type="button"
                  onClick={closeForm}
                  className="text-gray-500 hover:text-gray-800"
                  title="Close form"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Project Title */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Project Title *
                  </label>

                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="Enter project title"
                    required
                    className={inputClass}
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Description
                  </label>

                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe your project"
                    rows={3}
                    className={inputClass}
                  />
                </div>

                {/* Client and Budget */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Select Client *
                    </label>

                    <select
                      name="client"
                      value={formData.client}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    >
                      <option value="">Choose a client</option>

                      {clients.map((client) => (
                        <option key={client._id} value={client._id}>
                          {client.name}
                          {client.company ? ` - ${client.company}` : ""}
                        </option>
                      ))}
                    </select>

                    {clients.length === 0 && (
                      <p className="mt-2 text-xs text-red-500">
                        Add a client before creating a project.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Project Budget (₹) *
                    </label>

                    <input
                      type="number"
                      name="budget"
                      value={formData.budget}
                      onChange={handleChange}
                      placeholder="Enter budget"
                      min="0"
                      required
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Start Date *
                    </label>

                    <input
                      type="date"
                      name="startDate"
                      value={formData.startDate}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Deadline *
                    </label>

                    <input
                      type="date"
                      name="deadline"
                      value={formData.deadline}
                      onChange={handleChange}
                      min={formData.startDate || undefined}
                      required
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Status and Priority */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Status
                    </label>

                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      className={inputClass}
                    >
                      <option value="Planning">Planning</option>
                      <option value="In Progress">In Progress</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Priority
                    </label>

                    <select
                      name="priority"
                      value={formData.priority}
                      onChange={handleChange}
                      className={inputClass}
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                </div>

                {/* Form Error */}
                {formError && (
                  <p className="text-sm text-red-600">{formError}</p>
                )}

                {/* Form Buttons */}
                <div className="flex justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || clients.length === 0}
                    className="rounded-lg bg-green-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    {saving
                      ? "Saving..."
                      : editingProjectId
                        ? "Update Project"
                        : "Create Project"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Projects List */}
          {loading ? (
            <p className="text-sm text-gray-500">Loading projects...</p>
          ) : filteredProjects.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-green-700">
                <FolderKanban size={30} />
              </div>

              <h2 className="text-lg font-semibold text-gray-900">
                {projects.length === 0 ? "No projects yet" : "No matching projects"}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                {projects.length === 0
                  ? "Your projects will appear here once you create them."
                  : "Try adjusting your search or status filter."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredProjects.map((project) => (
                <div
                  key={project._id}
                  className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                  {/* Project Title and Status */}
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/projects/${project._id}`}
                      className="text-lg font-semibold text-gray-900 hover:text-blue-600"
                    >
                      {project.title}
                    </Link>

                    <span className="rounded-md bg-green-50 px-2 py-1 text-xs text-green-700">
                      {project.status}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="mt-3 text-sm text-gray-500">
                    {project.description || "No description provided"}
                  </p>

                  {/* Project Details */}
                  <div className="mt-5 space-y-2 text-sm">
                    <p className="text-gray-600">
                      Client: {project.client?.name || "Unknown"}
                    </p>

                    <p className="text-gray-600">
                      Budget: ₹
                      {Number(project.budget).toLocaleString("en-IN")}
                    </p>

                    <p className="text-gray-600">
                      Deadline:{" "}
                      {new Date(project.deadline).toLocaleDateString("en-IN")}
                    </p>

                    <p className="text-gray-600">
                      Priority: {project.priority}
                    </p>
                  </div>

                  {/* Edit and Delete Buttons */}
                  <div className="mt-5 flex justify-end gap-2 border-t border-gray-100 pt-4">
                    <button
                      onClick={() => handleEdit(project)}
                      className="flex items-center gap-2 rounded-lg bg-blue-100 px-3 py-2 text-sm text-blue-700 hover:bg-blue-200"
                    >
                      <Pencil size={16} />
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(project._id)}
                      className="flex items-center gap-2 rounded-lg bg-red-100 px-3 py-2 text-sm text-red-700 hover:bg-red-200"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
    </AppShell>
  );
}
