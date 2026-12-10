"use client";

import { Suspense, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  CheckCircle2,
  ListTodo,
  Flag,
  ExternalLink,
  FileText,
  IndianRupee,
} from "lucide-react";

import AppShell from "@/components/common/AppShell";
import BackButton from "@/components/common/BackButton";

// Project interface
interface Project {
  _id: string;
  title: string;
  description: string;
  client: {
    _id: string;
    name: string;
    company?: string;
    email?: string;
  } | null;
  budget: number;
  startDate: string;
  deadline: string;
  status: string;
  priority: string;
}

// Task interface
interface Task {
  _id: string;
  title: string;
  description: string;
  project: string | { _id: string; title: string };
  type: "Task" | "Milestone";
  dueDate: string;
  priority: "Low" | "Medium" | "High";
  status: "To Do" | "In Progress" | "Completed";
}

// Deliverable interface
interface Deliverable {
  _id: string;
  title: string;
  description: string;
  submissionDate: string;
  fileUrl: string;
  status: "Pending" | "Submitted" | "Approved" | "Revision Required";
}

// Payment interface
interface Payment {
  _id: string;
  amount: number;
  paymentDate: string;
  paymentMethod: "Cash" | "UPI" | "Bank Transfer" | "Card" | "Other";
  paymentType: "Advance" | "Milestone" | "Final";
  notes: string;
}

const initialTaskForm = {
  title: "",
  description: "",
  type: "Task" as "Task" | "Milestone",
  dueDate: "",
  priority: "Medium" as "Low" | "Medium" | "High",
  status: "To Do" as "To Do" | "In Progress" | "Completed",
};

const initialDeliverableForm = {
  title: "",
  description: "",
  submissionDate: "",
  fileUrl: "",
  status: "Pending" as "Pending" | "Submitted" | "Approved" | "Revision Required",
};

const initialPaymentForm = {
  amount: "",
  paymentDate: "",
  paymentMethod: "UPI" as "Cash" | "UPI" | "Bank Transfer" | "Card" | "Other",
  paymentType: "Advance" as "Advance" | "Milestone" | "Final",
  notes: "",
};

const inputStyle =
  "w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600";

function formatDate(date: string) {
  if (!date) return "Not set";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Invalid date";
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function isOverdue(dueDate: string, status: string, todayStartMs: number | null) {
  if (todayStartMs === null || status === "Completed" || !dueDate) return false;
  const due = new Date(`${dueDate.split("T")[0]}T00:00:00`);
  return !Number.isNaN(due.getTime()) && due.getTime() < todayStartMs;
}

function deliverableStatusStyle(status: string) {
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

function ProjectDetailsContent() {
  const { id } = useParams<{ id: string }>();

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [todayStartMs, setTodayStartMs] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  // Task form state
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskForm, setTaskForm] = useState(initialTaskForm);
  const [taskError, setTaskError] = useState("");
  const [savingTask, setSavingTask] = useState(false);

  // Deliverable form state
  const [showDeliverableForm, setShowDeliverableForm] = useState(false);
  const [editingDeliverableId, setEditingDeliverableId] = useState<string | null>(null);
  const [deliverableForm, setDeliverableForm] = useState(initialDeliverableForm);
  const [deliverableError, setDeliverableError] = useState("");
  const [savingDeliverable, setSavingDeliverable] = useState(false);

  // Payment form state
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [paymentForm, setPaymentForm] = useState(initialPaymentForm);
  const [paymentError, setPaymentError] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);

  // Fetch project, tasks, deliverables, and payments
  useEffect(() => {
    let active = true;

    async function fetchData() {
      try {
        const [projectRes, taskRes, deliverableRes, paymentRes] =
          await Promise.all([
            fetch(`/api/projects/${id}`),
            fetch(`/api/tasks?projectId=${id}`),
            fetch(`/api/deliverables?projectId=${id}`),
            fetch(`/api/payments?projectId=${id}`),
          ]);

        const [projectResult, taskResult, deliverableResult, paymentResult] =
          await Promise.all([
            projectRes.json().catch(() => null),
            taskRes.json().catch(() => null),
            deliverableRes.json().catch(() => null),
            paymentRes.json().catch(() => null),
          ]);

        if (!projectRes.ok || !projectResult?.success) {
          throw new Error(projectResult?.message || "Project not found");
        }

        if (active) {
          setProject(projectResult.data);
          setTasks(taskRes.ok && taskResult?.success ? taskResult.data || [] : []);
          setDeliverables(
            deliverableRes.ok && deliverableResult?.success
              ? deliverableResult.data || []
              : []
          );
          setPayments(
            paymentRes.ok && paymentResult?.success ? paymentResult.data || [] : []
          );
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          setTodayStartMs(today.getTime());
        }
      } catch (err) {
        console.error("Failed to fetch project data:", err);
        if (active) {
          setPageError(
            err instanceof Error ? err.message : "Unable to load project details."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (id) fetchData();
    return () => {
      active = false;
    };
  }, [id]);

  // --- TASK HANDLERS ---
  function handleAddTask(type: "Task" | "Milestone" = "Task") {
    setEditingTaskId(null);
    setTaskForm({ ...initialTaskForm, type });
    setTaskError("");
    setShowTaskForm(true);
  }

  function handleEditTask(task: Task) {
    setEditingTaskId(task._id);
    setTaskForm({
      title: task.title,
      description: task.description || "",
      type: task.type,
      dueDate: task.dueDate.split("T")[0],
      priority: task.priority,
      status: task.status,
    });
    setTaskError("");
    setShowTaskForm(true);
  }

  function closeTaskForm() {
    setShowTaskForm(false);
    setEditingTaskId(null);
    setTaskForm({ ...initialTaskForm });
    setTaskError("");
  }

  async function handleSubmitTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (savingTask) return;
    setSavingTask(true);
    setTaskError("");

    try {
      const url = editingTaskId ? `/api/tasks/${editingTaskId}` : "/api/tasks";
      const response = await fetch(url, {
        method: editingTaskId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...taskForm, project: id }),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to save item");
      }

      if (editingTaskId) {
        setTasks((prev) =>
          prev.map((t) => (t._id === editingTaskId ? result.data : t))
        );
      } else {
        setTasks((prev) => [result.data, ...prev]);
      }
      closeTaskForm();
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSavingTask(false);
    }
  }

  async function handleQuickTaskStatus(
    taskId: string,
    status: "To Do" | "In Progress" | "Completed"
  ) {
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to update task status");
      }
      setTasks((prev) => prev.map((t) => (t._id === taskId ? result.data : t)));
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : "Failed to update task status"
      );
    }
  }

  async function handleDeleteTask(taskId: string) {
    if (!window.confirm("Are you sure you want to delete this item?")) return;

    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "DELETE",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to delete item");
      }
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Failed to delete item");
    }
  }

  // --- DELIVERABLE HANDLERS ---
  function handleAddDeliverable() {
    setEditingDeliverableId(null);
    setDeliverableForm({ ...initialDeliverableForm });
    setDeliverableError("");
    setShowDeliverableForm(true);
  }

  function handleEditDeliverable(item: Deliverable) {
    setEditingDeliverableId(item._id);
    setDeliverableForm({
      title: item.title,
      description: item.description || "",
      submissionDate: item.submissionDate.split("T")[0],
      fileUrl: item.fileUrl || "",
      status: item.status,
    });
    setDeliverableError("");
    setShowDeliverableForm(true);
  }

  function closeDeliverableForm() {
    setShowDeliverableForm(false);
    setEditingDeliverableId(null);
    setDeliverableForm({ ...initialDeliverableForm });
    setDeliverableError("");
  }

  async function handleSubmitDeliverable(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (savingDeliverable) return;
    setSavingDeliverable(true);
    setDeliverableError("");

    try {
      const url = editingDeliverableId
        ? `/api/deliverables/${editingDeliverableId}`
        : "/api/deliverables";
      const response = await fetch(url, {
        method: editingDeliverableId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...deliverableForm, project: id }),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to save deliverable");
      }

      if (editingDeliverableId) {
        setDeliverables((prev) =>
          prev.map((d) => (d._id === editingDeliverableId ? result.data : d))
        );
      } else {
        setDeliverables((prev) => [result.data, ...prev]);
      }
      closeDeliverableForm();
    } catch (err) {
      setDeliverableError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSavingDeliverable(false);
    }
  }

  async function handleQuickDeliverableStatus(
    deliverableId: string,
    status: Deliverable["status"]
  ) {
    try {
      const response = await fetch(`/api/deliverables/${deliverableId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to update deliverable");
      }
      setDeliverables((prev) =>
        prev.map((d) => (d._id === deliverableId ? result.data : d))
      );
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : "Failed to update deliverable"
      );
    }
  }

  async function handleDeleteDeliverable(deliverableId: string) {
    if (!window.confirm("Are you sure you want to delete this deliverable?"))
      return;

    try {
      const response = await fetch(`/api/deliverables/${deliverableId}`, {
        method: "DELETE",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to delete deliverable");
      }
      setDeliverables((prev) => prev.filter((d) => d._id !== deliverableId));
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : "Failed to delete deliverable"
      );
    }
  }

  // --- PAYMENT HANDLERS ---
  function handleAddPayment() {
    setEditingPaymentId(null);
    setPaymentForm({
      ...initialPaymentForm,
      paymentDate: new Date().toISOString().split("T")[0],
    });
    setPaymentError("");
    setShowPaymentForm(true);
  }

  function handleEditPayment(payment: Payment) {
    setEditingPaymentId(payment._id);
    setPaymentForm({
      amount: String(payment.amount),
      paymentDate: payment.paymentDate.split("T")[0],
      paymentMethod: payment.paymentMethod,
      paymentType: payment.paymentType,
      notes: payment.notes || "",
    });
    setPaymentError("");
    setShowPaymentForm(true);
  }

  function closePaymentForm() {
    setShowPaymentForm(false);
    setEditingPaymentId(null);
    setPaymentForm({ ...initialPaymentForm });
    setPaymentError("");
  }

  async function handleSubmitPayment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (savingPayment) return;
    setSavingPayment(true);
    setPaymentError("");

    try {
      const url = editingPaymentId
        ? `/api/payments/${editingPaymentId}`
        : "/api/payments";
      const response = await fetch(url, {
        method: editingPaymentId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...paymentForm,
          project: id,
          amount: Number(paymentForm.amount),
        }),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to save payment");
      }

      if (editingPaymentId) {
        setPayments((prev) =>
          prev.map((p) => (p._id === editingPaymentId ? result.data : p))
        );
      } else {
        setPayments((prev) => [result.data, ...prev]);
      }
      closePaymentForm();
    } catch (err) {
      setPaymentError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSavingPayment(false);
    }
  }

  async function handleDeletePayment(paymentId: string) {
    if (!window.confirm("Are you sure you want to delete this payment?")) return;

    try {
      const response = await fetch(`/api/payments/${paymentId}`, {
        method: "DELETE",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to delete payment");
      }
      setPayments((prev) => prev.filter((p) => p._id !== paymentId));
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : "Failed to delete payment"
      );
    }
  }

  // Calculations
  const overdueCount = tasks.filter((t) =>
    isOverdue(t.dueDate, t.status, todayStartMs)
  ).length;
  const taskItems = tasks.filter((t) => t.type === "Task");
  const milestoneItems = tasks.filter((t) => t.type === "Milestone");
  const completedCount = tasks.filter((t) => t.status === "Completed").length;
  const progress =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const totalPaid = useMemo(
    () => payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [payments]
  );
  const remainingBalance = Math.max(0, (project?.budget ?? 0) - totalPaid);

  function renderTaskItems(items: Task[]) {
    if (items.length === 0) {
      return (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
          No items added yet.
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {items.map((task) => (
          <div
            key={task._id}
            className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <div className="mt-1">
                {task.status === "Completed" ? (
                  <CheckCircle2 className="text-green-600" size={20} />
                ) : (
                  <ListTodo className="text-gray-400" size={20} />
                )}
              </div>

              <div>
                <h3
                  className={`font-semibold ${
                    task.status === "Completed"
                      ? "text-gray-400 line-through"
                      : "text-gray-800"
                  }`}
                >
                  {task.title}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {task.description || "No description provided"}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  <select
                    value={task.status}
                    aria-label={`Status for ${task.title}`}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                      handleQuickTaskStatus(
                        task._id,
                        e.target.value as Task["status"]
                      )
                    }
                    className={`rounded-full px-3 py-1 font-medium outline-none cursor-pointer ${
                      task.status === "Completed"
                        ? "bg-green-100 text-green-700"
                        : task.status === "In Progress"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>

                  <span className="flex items-center gap-1 text-gray-500">
                    <Flag size={13} />
                    {task.priority}
                  </span>

                  <span className="flex items-center gap-1 text-gray-500">
                    <CalendarDays size={13} />
                    {formatDate(task.dueDate)}
                  </span>

                  {isOverdue(task.dueDate, task.status, todayStartMs) && (
                    <span className="rounded-full bg-red-100 px-3 py-1 font-medium text-red-700">
                      Overdue
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-2 sm:shrink-0">
              <button
                type="button"
                onClick={() => handleEditTask(task)}
                className="flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-600 hover:bg-blue-100"
              >
                <Pencil size={15} />
                Edit
              </button>

              <button
                type="button"
                onClick={() => handleDeleteTask(task._id)}
                className="flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 hover:bg-red-100"
              >
                <Trash2 size={15} />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <AppShell>
      {/* Back button */}
      <div className="mb-6">
        <BackButton fallbackHref="/projects" />
      </div>

      {loading ? (
        <div className="py-12 text-sm text-gray-500">Loading project...</div>
      ) : !project ? (
        <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
          <p className="text-red-600 mb-3">
            {pageError || "Project not found."}
          </p>
          <Link
            href="/projects"
            className="text-sm font-medium text-green-700 hover:underline"
          >
            Return to Projects
          </Link>
        </div>
      ) : (
        <>
          {pageError && (
            <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {pageError}
            </div>
          )}

          {/* Project information */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {project.title}
                </h1>

                <p className="mt-2 text-gray-500">
                  {project.description || "No description provided."}
                </p>
              </div>

              <span className="w-fit rounded-full bg-green-100 px-3.5 py-1 text-sm font-medium text-green-700">
                {project.status}
              </span>
            </div>

            {/* Project details grid */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-sm text-gray-500">Client</p>
                {project.client?._id ? (
                  <Link
                    href={`/clients/${project.client._id}`}
                    className="mt-1 inline-block font-semibold text-gray-900 hover:text-green-700"
                  >
                    {project.client.name}
                  </Link>
                ) : (
                  <p className="mt-1 font-semibold text-gray-900">Unknown</p>
                )}
                <p className="text-sm text-gray-500">
                  {project.client?.company}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Budget</p>
                <p className="mt-1 font-semibold text-gray-900">
                  {formatCurrency(project.budget)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Priority</p>
                <p className="mt-1 font-semibold text-gray-900">
                  {project.priority}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Start Date</p>
                <p className="mt-1 font-semibold text-gray-900">
                  {formatDate(project.startDate)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Deadline</p>
                <p className="mt-1 font-semibold text-gray-900">
                  {formatDate(project.deadline)}
                </p>
              </div>
            </div>
          </div>

          {/* Tasks and milestones section */}
          <div className="mt-8">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Tasks & Milestones
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Manage project activities and track progress.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleAddTask("Task")}
                  className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                >
                  <Plus size={17} />
                  Add Task
                </button>

                <button
                  type="button"
                  onClick={() => handleAddTask("Milestone")}
                  className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <Plus size={17} />
                  Add Milestone
                </button>
              </div>
            </div>

            {/* Overall progress */}
            <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-800">Overall Progress</p>
                  <p className="text-sm text-gray-500">
                    {completedCount} of {tasks.length} items completed
                  </p>
                  {overdueCount > 0 && (
                    <p className="mt-1 text-sm text-red-600">
                      {overdueCount} overdue item{overdueCount === 1 ? "" : "s"}
                    </p>
                  )}
                </div>

                <span className="text-xl font-bold text-green-700">
                  {progress}%
                </span>
              </div>

              <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-green-600 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Create/Edit task form */}
            {showTaskForm && (
              <div className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-gray-900">
                    {editingTaskId ? "Edit Item" : `Create ${taskForm.type}`}
                  </h3>

                  <button
                    type="button"
                    onClick={closeTaskForm}
                    aria-label="Close form"
                  >
                    <X size={20} className="text-gray-500" />
                  </button>
                </div>

                <form onSubmit={handleSubmitTask} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Title *
                    </label>
                    <input
                      value={taskForm.title}
                      onChange={(e) =>
                        setTaskForm({ ...taskForm, title: e.target.value })
                      }
                      required
                      placeholder="Enter title"
                      className={inputStyle}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Description
                    </label>
                    <textarea
                      value={taskForm.description}
                      onChange={(e) =>
                        setTaskForm({
                          ...taskForm,
                          description: e.target.value,
                        })
                      }
                      rows={3}
                      placeholder="Enter description"
                      className={inputStyle}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Type
                      </label>
                      <select
                        value={taskForm.type}
                        onChange={(e) =>
                          setTaskForm({
                            ...taskForm,
                            type: e.target.value as "Task" | "Milestone",
                          })
                        }
                        className={inputStyle}
                      >
                        <option value="Task">Task</option>
                        <option value="Milestone">Milestone</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Due Date *
                      </label>
                      <input
                        type="date"
                        value={taskForm.dueDate}
                        onChange={(e) =>
                          setTaskForm({ ...taskForm, dueDate: e.target.value })
                        }
                        required
                        className={inputStyle}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Priority
                      </label>
                      <select
                        value={taskForm.priority}
                        onChange={(e) =>
                          setTaskForm({
                            ...taskForm,
                            priority: e.target.value as "Low" | "Medium" | "High",
                          })
                        }
                        className={inputStyle}
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Status
                      </label>
                      <select
                        value={taskForm.status}
                        onChange={(e) =>
                          setTaskForm({
                            ...taskForm,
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

                  {taskError && (
                    <p className="text-sm text-red-600">{taskError}</p>
                  )}

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={savingTask}
                      className="rounded-lg bg-green-600 px-5 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                    >
                      {savingTask
                        ? "Saving..."
                        : editingTaskId
                          ? "Update Item"
                          : "Create Item"}
                    </button>

                    <button
                      type="button"
                      onClick={closeTaskForm}
                      className="rounded-lg border border-gray-300 px-5 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Tasks list */}
            <div className="mb-8">
              <h3 className="mb-4 text-lg font-semibold text-gray-800">
                Tasks ({taskItems.length})
              </h3>
              {renderTaskItems(taskItems)}
            </div>

            {/* Milestones list */}
            <div>
              <h3 className="mb-4 text-lg font-semibold text-gray-800">
                Milestones ({milestoneItems.length})
              </h3>
              {renderTaskItems(milestoneItems)}
            </div>
          </div>

          {/* Deliverables section */}
          <div className="mt-10">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Deliverables ({deliverables.length})
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Track submissions, external file links, and approvals for this project.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddDeliverable}
                className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 w-fit"
              >
                <Plus size={17} />
                Add Deliverable
              </button>
            </div>

            {showDeliverableForm && (
              <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-gray-900">
                    {editingDeliverableId
                      ? "Edit Deliverable"
                      : "Add Deliverable"}
                  </h3>
                  <button
                    type="button"
                    onClick={closeDeliverableForm}
                    aria-label="Close deliverable form"
                  >
                    <X size={20} className="text-gray-500" />
                  </button>
                </div>

                <form onSubmit={handleSubmitDeliverable} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Title *
                      </label>
                      <input
                        required
                        value={deliverableForm.title}
                        onChange={(e) =>
                          setDeliverableForm({
                            ...deliverableForm,
                            title: e.target.value,
                          })
                        }
                        placeholder="e.g. Final Figma Prototype"
                        className={inputStyle}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Submission Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={deliverableForm.submissionDate}
                        onChange={(e) =>
                          setDeliverableForm({
                            ...deliverableForm,
                            submissionDate: e.target.value,
                          })
                        }
                        className={inputStyle}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        File URL
                      </label>
                      <input
                        type="url"
                        value={deliverableForm.fileUrl}
                        onChange={(e) =>
                          setDeliverableForm({
                            ...deliverableForm,
                            fileUrl: e.target.value,
                          })
                        }
                        placeholder="https://drive.google.com/..."
                        className={inputStyle}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Status
                      </label>
                      <select
                        value={deliverableForm.status}
                        onChange={(e) =>
                          setDeliverableForm({
                            ...deliverableForm,
                            status: e.target.value as Deliverable["status"],
                          })
                        }
                        className={inputStyle}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Submitted">Submitted</option>
                        <option value="Approved">Approved</option>
                        <option value="Revision Required">
                          Revision Required
                        </option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={deliverableForm.description}
                      onChange={(e) =>
                        setDeliverableForm({
                          ...deliverableForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Describe this deliverable..."
                      className={inputStyle}
                    />
                  </div>

                  {deliverableError && (
                    <p className="text-sm text-red-600">{deliverableError}</p>
                  )}

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={savingDeliverable}
                      className="rounded-lg bg-green-600 px-5 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                    >
                      {savingDeliverable
                        ? "Saving..."
                        : editingDeliverableId
                          ? "Update Deliverable"
                          : "Save Deliverable"}
                    </button>
                    <button
                      type="button"
                      onClick={closeDeliverableForm}
                      className="rounded-lg border border-gray-300 px-5 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {deliverables.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
                <FileText className="mx-auto mb-2 text-gray-300" size={28} />
                No deliverables recorded for this project yet.
              </div>
            ) : (
              <div className="space-y-3">
                {deliverables.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {item.description || "No description provided"}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                        <select
                          value={item.status}
                          aria-label={`Status for ${item.title}`}
                          onChange={(e) =>
                            handleQuickDeliverableStatus(
                              item._id,
                              e.target.value as Deliverable["status"]
                            )
                          }
                          className={`rounded-full px-3 py-1 font-medium outline-none cursor-pointer ${deliverableStatusStyle(
                            item.status
                          )}`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Submitted">Submitted</option>
                          <option value="Approved">Approved</option>
                          <option value="Revision Required">
                            Revision Required
                          </option>
                        </select>

                        <span className="flex items-center gap-1 text-gray-500">
                          <CalendarDays size={13} />
                          {formatDate(item.submissionDate)}
                        </span>

                        {item.fileUrl && (
                          <a
                            href={item.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
                          >
                            Open Link
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2 sm:shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditDeliverable(item)}
                        className="flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-600 hover:bg-blue-100"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteDeliverable(item._id)}
                        className="flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 hover:bg-red-100"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment History section */}
          <div className="mt-10">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Payment History ({payments.length})
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Track payments received and remaining balance for this project.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddPayment}
                className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 w-fit"
              >
                <Plus size={17} />
                Add Payment
              </button>
            </div>

            {/* Project financial summary */}
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Project Budget</p>
                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {formatCurrency(project.budget)}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Total Paid</p>
                <p className="mt-2 text-2xl font-bold text-green-700">
                  {formatCurrency(totalPaid)}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Remaining Balance</p>
                <p className="mt-2 text-2xl font-bold text-orange-600">
                  {formatCurrency(remainingBalance)}
                </p>
              </div>
            </div>

            {showPaymentForm && (
              <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-gray-900">
                    {editingPaymentId ? "Edit Payment" : "Record Payment"}
                  </h3>
                  <button
                    type="button"
                    onClick={closePaymentForm}
                    aria-label="Close payment form"
                  >
                    <X size={20} className="text-gray-500" />
                  </button>
                </div>

                <form onSubmit={handleSubmitPayment} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Amount (₹) *
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        step="0.01"
                        value={paymentForm.amount}
                        onChange={(e) =>
                          setPaymentForm({
                            ...paymentForm,
                            amount: e.target.value,
                          })
                        }
                        placeholder="Enter amount"
                        className={inputStyle}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Payment Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={paymentForm.paymentDate}
                        onChange={(e) =>
                          setPaymentForm({
                            ...paymentForm,
                            paymentDate: e.target.value,
                          })
                        }
                        className={inputStyle}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Payment Method *
                      </label>
                      <select
                        value={paymentForm.paymentMethod}
                        onChange={(e) =>
                          setPaymentForm({
                            ...paymentForm,
                            paymentMethod: e.target.value as Payment["paymentMethod"],
                          })
                        }
                        className={inputStyle}
                      >
                        {["Cash", "UPI", "Bank Transfer", "Card", "Other"].map(
                          (method) => (
                            <option key={method} value={method}>
                              {method}
                            </option>
                          )
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Payment Type *
                      </label>
                      <select
                        value={paymentForm.paymentType}
                        onChange={(e) =>
                          setPaymentForm({
                            ...paymentForm,
                            paymentType: e.target.value as Payment["paymentType"],
                          })
                        }
                        className={inputStyle}
                      >
                        {["Advance", "Milestone", "Final"].map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Notes
                    </label>
                    <textarea
                      rows={2}
                      value={paymentForm.notes}
                      onChange={(e) =>
                        setPaymentForm({
                          ...paymentForm,
                          notes: e.target.value,
                        })
                      }
                      placeholder="Optional payment notes..."
                      className={inputStyle}
                    />
                  </div>

                  {paymentError && (
                    <p className="text-sm text-red-600">{paymentError}</p>
                  )}

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={savingPayment}
                      className="rounded-lg bg-green-600 px-5 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                    >
                      {savingPayment
                        ? "Saving..."
                        : editingPaymentId
                          ? "Update Payment"
                          : "Save Payment"}
                    </button>
                    <button
                      type="button"
                      onClick={closePaymentForm}
                      className="rounded-lg border border-gray-300 px-5 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {payments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
                <IndianRupee
                  className="mx-auto mb-2 text-gray-300"
                  size={28}
                />
                No payments recorded for this project yet.
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-5 py-3.5">Amount</th>
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5">Method</th>
                        <th className="px-5 py-3.5">Type</th>
                        <th className="px-5 py-3.5">Notes</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {payments.map((payment) => (
                        <tr key={payment._id} className="hover:bg-gray-50">
                          <td className="px-5 py-4 font-semibold text-green-700">
                            {formatCurrency(payment.amount)}
                          </td>
                          <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                            {formatDate(payment.paymentDate)}
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {payment.paymentMethod}
                          </td>
                          <td className="px-5 py-4">
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                              {payment.paymentType}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-gray-500 max-w-xs truncate">
                            {payment.notes || "—"}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleEditPayment(payment)}
                                className="rounded-md p-2 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                                title="Edit payment"
                              >
                                <Pencil size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePayment(payment._id)}
                                className="rounded-md p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                                title="Delete payment"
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
              </div>
            )}
          </div>
        </>
      )}
    </AppShell>
  );
}

export default function ProjectDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 p-8 text-sm text-gray-500">
          Loading project...
        </div>
      }
    >
      <ProjectDetailsContent />
    </Suspense>
  );
}
