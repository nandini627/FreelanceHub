"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Pencil, Trash2, Plus, X } from "lucide-react";

import AppShell from "@/frontend/components/AppShell";
import BackButton from "@/frontend/components/BackButton";

interface Project {
  _id: string;
  title: string;
}

interface Task {
  _id: string;
  title: string;
  description?: string;
  project?:
    | {
        _id: string;
        title: string;
      }
    | string
    | null;
  type?: "Task" | "Milestone";
  dueDate?: string;
  priority: "Low" | "Medium" | "High";
  status: "To Do" | "In Progress" | "Completed";
}

const initialForm = {
  title: "",
  description: "",
  project: "",
  type: "Task" as "Task" | "Milestone",
  dueDate: "",
  priority: "Medium" as "Low" | "Medium" | "High",
  status: "To Do" as "To Do" | "In Progress" | "Completed",
};

function isOverdue(
  dueDate?: string,
  status?: string,
  todayStartMs: number | null = null
) {
  if (todayStartMs === null || !dueDate || status === "Completed") return false;
  const due = new Date(`${dueDate.split("T")[0]}T00:00:00`);
  return !Number.isNaN(due.getTime()) && due.getTime() < todayStartMs;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [todayStartMs, setTodayStartMs] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const [form, setForm] = useState(initialForm);

  // Fetch tasks
  const fetchTasks = async () => {
    try {
      const res = await fetch("/api/tasks");
      const result = await res.json().catch(() => null);

      if (!res.ok || !result?.success) {
        throw new Error(result?.message || "Unable to fetch tasks");
      }

      setTasks(result.data || []);
    } catch (err) {
      console.error("Error fetching tasks:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load tasks. Please refresh the page."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [tasksRes, projectsRes] = await Promise.all([
          fetch("/api/tasks"),
          fetch("/api/projects"),
        ]);

        const tasksResult = await tasksRes.json().catch(() => null);
        const projectsResult = await projectsRes.json().catch(() => null);

        if (!tasksRes.ok || !tasksResult?.success) {
          throw new Error(tasksResult?.message || "Unable to fetch tasks");
        }

        if (active) {
          setTasks(tasksResult.data || []);
          if (projectsRes.ok && projectsResult?.success) {
            setProjects(projectsResult.data || []);
          }
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          setTodayStartMs(today.getTime());
        }
      } catch (err) {
        console.error("Error fetching tasks:", err);
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load tasks. Please refresh the page."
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

  // Reset form
  const resetForm = () => {
    setForm({ ...initialForm });
    setEditingTaskId(null);
    setModalError("");
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTaskId(task._id);
    setForm({
      title: task.title,
      description: task.description || "",
      project:
        task.project && typeof task.project === "object"
          ? task.project._id
          : typeof task.project === "string"
            ? task.project
            : "",
      type: task.type || "Task",
      dueDate: task.dueDate ? task.dueDate.split("T")[0] : "",
      priority: task.priority,
      status: task.status,
    });
    setModalError("");
    setShowModal(true);
  };

  // Create or update task
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setModalError("");

    try {
      const url = editingTaskId ? `/api/tasks/${editingTaskId}` : "/api/tasks";
      const res = await fetch(url, {
        method: editingTaskId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const result = await res.json().catch(() => null);

      if (!res.ok || !result?.success) {
        throw new Error(result?.message || "Unable to save task");
      }

      resetForm();
      setShowModal(false);
      await fetchTasks();
    } catch (err) {
      console.error("Error saving task:", err);
      setModalError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving the task."
      );
    } finally {
      setSaving(false);
    }
  };

  // Update task status
  const updateStatus = async (id: string, status: string) => {
    try {
      setError("");
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const result = await res.json().catch(() => null);

      if (!res.ok || !result?.success) {
        throw new Error(result?.message || "Unable to update task");
      }

      await fetchTasks();
    } catch (err) {
      console.error("Error updating task:", err);
      setError(err instanceof Error ? err.message : "Unable to update task.");
    }
  };

  // Delete task
  const deleteTask = async (id: string) => {
    if (!confirm("Are you sure you want to delete this task?")) return;

    try {
      setError("");
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      const result = await res.json().catch(() => null);

      if (!res.ok || !result?.success) {
        throw new Error(result?.message || "Unable to delete task");
      }

      await fetchTasks();
    } catch (err) {
      console.error("Error deleting task:", err);
      setError(err instanceof Error ? err.message : "Unable to delete task.");
    }
  };

  // Search and filter
  const filteredTasks = tasks.filter((task) => {
    const projectName =
      task.project && typeof task.project === "object"
        ? task.project.title || ""
        : "";
    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      projectName.toLowerCase().includes(search.toLowerCase());

    const matchesFilter = filter === "All" || task.status === filter;

    return matchesSearch && matchesFilter;
  });

  // Priority colors
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-700";
      case "Medium":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-green-100 text-green-700";
    }
  };

  // Status colors
  const getStatusColor = (status: string) => {
    switch (status) {
      case "Completed":
        return "bg-green-100 text-green-700";
      case "In Progress":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Statistics
  const completed = tasks.filter((t) => t.status === "Completed").length;
  const inProgress = tasks.filter((t) => t.status === "In Progress").length;
  const pending = tasks.filter((t) => t.status === "To Do").length;

  const inputStyle =
    "w-full border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600";

  return (
    <AppShell>
      {/* Back button */}
      <div className="mb-4">
        <BackButton fallbackHref="/" />
      </div>

      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          <p className="text-sm text-gray-500 mt-2">
            Manage and track all your project tasks and milestones.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium"
        >
          <Plus size={18} />
          New Task
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {[
          { label: "Total Tasks", value: tasks.length },
          { label: "To Do", value: pending },
          { label: "In Progress", value: inProgress },
          { label: "Completed", value: completed },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm"
          >
            <p className="text-gray-500 text-sm">{item.label}</p>
            <h2 className="text-2xl font-bold mt-3 text-gray-900">
              {item.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Search and Filter */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6">
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <input
            type="text"
            placeholder="Search tasks or projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputStyle} sm:w-80`}
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className={`${inputStyle} sm:w-48`}
          >
            <option value="All">All Status</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Fetch Error */}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Tasks Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[820px] text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
              <tr>
                <th className="p-4">Task</th>
                <th className="p-4">Project</th>
                <th className="p-4">Deadline</th>
                <th className="p-4">Priority</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center p-10 text-gray-500">
                    Loading tasks...
                  </td>
                </tr>
              ) : filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center p-10 text-gray-500">
                    No tasks found. Create your first task!
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => {
                  const projectObj =
                    task.project && typeof task.project === "object"
                      ? task.project
                      : null;
                  const overdue = isOverdue(task.dueDate, task.status, todayStartMs);

                  return (
                    <tr key={task._id} className="hover:bg-gray-50">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-gray-900">
                            {task.title}
                          </p>
                          {task.type === "Milestone" && (
                            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
                              Milestone
                            </span>
                          )}
                        </div>

                        {task.description && (
                          <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                            {task.description}
                          </p>
                        )}
                      </td>

                      <td className="p-4 text-gray-600">
                        {projectObj?._id ? (
                          <Link
                            href={`/projects/${projectObj._id}`}
                            className="hover:text-green-700 font-medium"
                          >
                            {projectObj.title}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="text-gray-600">
                            {task.dueDate
                              ? new Date(task.dueDate).toLocaleDateString(
                                  "en-IN"
                                )
                              : "—"}
                          </span>
                          {overdue && (
                            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">
                              Overdue
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getPriorityColor(
                            task.priority
                          )}`}
                        >
                          {task.priority}
                        </span>
                      </td>

                      <td className="p-4">
                        <select
                          value={task.status}
                          aria-label={`Status for ${task.title}`}
                          onChange={(e) =>
                            updateStatus(task._id, e.target.value)
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border-0 outline-none cursor-pointer ${getStatusColor(
                            task.status
                          )}`}
                        >
                          <option value="To Do">To Do</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>

                      <td className="p-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(task)}
                            className="rounded-md p-2 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                            title="Edit task"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteTask(task._id)}
                            className="rounded-md p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                            title="Delete task"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Task Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-center items-start sm:items-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden my-auto shadow-xl">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-6 border-b border-gray-200 shrink-0">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingTaskId ? "Edit Task" : "Create New Task"}
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  {editingTaskId
                    ? "Update task details below."
                    : "Add a task to one of your projects."}
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                aria-label="Close modal"
                className="text-gray-500 hover:text-gray-900"
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-col flex-1 min-h-0"
            >
              {/* Scrollable Form Fields */}
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Task Title *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="Enter task title"
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    placeholder="Enter task description"
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    rows={3}
                    className={inputStyle}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Select Project *
                    </label>
                    <select
                      required
                      value={form.project}
                      onChange={(e) =>
                        setForm({ ...form, project: e.target.value })
                      }
                      className={inputStyle}
                    >
                      <option value="">Select Project</option>
                      {projects.map((project) => (
                        <option key={project._id} value={project._id}>
                          {project.title}
                        </option>
                      ))}
                    </select>
                    {projects.length === 0 && (
                      <p className="text-xs text-red-600 mt-1">
                        No projects available. Create a project first.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type
                    </label>
                    <select
                      value={form.type}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          type: e.target.value as "Task" | "Milestone",
                        })
                      }
                      className={inputStyle}
                    >
                      <option value="Task">Task</option>
                      <option value="Milestone">Milestone</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Deadline *
                  </label>
                  <input
                    required
                    type="date"
                    value={form.dueDate}
                    onChange={(e) =>
                      setForm({ ...form, dueDate: e.target.value })
                    }
                    className={inputStyle}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Priority
                    </label>
                    <select
                      value={form.priority}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          priority: e.target.value as "Low" | "Medium" | "High",
                        })
                      }
                      className={inputStyle}
                    >
                      <option value="Low">Low Priority</option>
                      <option value="Medium">Medium Priority</option>
                      <option value="High">High Priority</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          status: e.target.value as Task["status"],
                        })
                      }
                      className={inputStyle}
                    >
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>

                {modalError && (
                  <p className="text-sm text-red-600">{modalError}</p>
                )}
              </div>

              {/* Always Visible Form Actions */}
              <div className="p-5 border-t border-gray-200 bg-white flex justify-end gap-3 shrink-0">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || projects.length === 0}
                  className="px-5 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                >
                  {saving
                    ? "Saving..."
                    : editingTaskId
                      ? "Update Task"
                      : "Save Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
