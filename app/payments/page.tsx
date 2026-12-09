"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  IndianRupee,
  Wallet,
  Receipt,
  Search,
} from "lucide-react";

import AppShell from "@/frontend/components/AppShell";
import BackButton from "@/frontend/components/BackButton";

interface Project {
  _id: string;
  title: string;
  budget: number;
  client?: {
    name: string;
    company?: string;
  } | null;
}

interface Payment {
  _id: string;
  project: Project | null;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  paymentType: string;
  notes: string;
}

const initialForm = {
  project: "",
  amount: "",
  paymentDate: "",
  paymentMethod: "UPI",
  paymentType: "Advance",
  notes: "",
};

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");

  // Fetch payments and projects
  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [paymentRes, projectRes] = await Promise.all([
        fetch("/api/payments"),
        fetch("/api/projects"),
      ]);

      const paymentResult = await paymentRes.json().catch(() => null);
      const projectResult = await projectRes.json().catch(() => null);

      if (!paymentRes.ok || !paymentResult?.success) {
        throw new Error(paymentResult?.message || "Failed to load payments");
      }

      if (!projectRes.ok || !projectResult?.success) {
        throw new Error(projectResult?.message || "Failed to load projects");
      }

      setPayments(paymentResult.data || []);
      setProjects(projectResult.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [paymentRes, projectRes] = await Promise.all([
          fetch("/api/payments"),
          fetch("/api/projects"),
        ]);

        const paymentResult = await paymentRes.json().catch(() => null);
        const projectResult = await projectRes.json().catch(() => null);

        if (!paymentRes.ok || !paymentResult?.success) {
          throw new Error(paymentResult?.message || "Failed to load payments");
        }

        if (!projectRes.ok || !projectResult?.success) {
          throw new Error(projectResult?.message || "Failed to load projects");
        }

        if (active) {
          setPayments(paymentResult.data || []);
          setProjects(projectResult.data || []);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Something went wrong");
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

  // Calculate payment statistics
  const totalReceived = useMemo(
    () => payments.reduce((total, payment) => total + payment.amount, 0),
    [payments]
  );

  const totalProjectBudget = useMemo(
    () => projects.reduce((total, project) => total + project.budget, 0),
    [projects]
  );

  // Per-project breakdown (accurate non-negative balance per project)
  const projectSummaries = useMemo(() => {
    const map = new Map<string, { totalPaid: number; count: number }>();

    for (const payment of payments) {
      const pid = payment.project?._id;
      if (pid) {
        const current = map.get(pid) ?? { totalPaid: 0, count: 0 };
        map.set(pid, {
          totalPaid: current.totalPaid + (Number(payment.amount) || 0),
          count: current.count + 1,
        });
      }
    }

    return projects.map((project) => {
      const entry = map.get(project._id) ?? { totalPaid: 0, count: 0 };
      const remaining = Math.max(0, project.budget - entry.totalPaid);
      return {
        ...project,
        totalPaid: entry.totalPaid,
        paymentCount: entry.count,
        remaining,
      };
    });
  }, [payments, projects]);

  const outstanding = useMemo(
    () => projectSummaries.reduce((sum, p) => sum + p.remaining, 0),
    [projectSummaries]
  );

  // Monthly payments received summary
  const monthlySummary = useMemo(() => {
    const groups = new Map<
      string,
      { label: string; total: number; count: number }
    >();

    for (const payment of payments) {
      const date = new Date(payment.paymentDate);
      if (Number.isNaN(date.getTime())) continue;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const label = date.toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      });
      const current = groups.get(key) ?? { label, total: 0, count: 0 };
      groups.set(key, {
        label,
        total: current.total + (Number(payment.amount) || 0),
        count: current.count + 1,
      });
    }

    return Array.from(groups.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, value]) => ({ key, ...value }));
  }, [payments]);

  // Search payments
  const filteredPayments = payments.filter((payment) => {
    const projectName = payment.project?.title || "";

    return (
      projectName.toLowerCase().includes(search.toLowerCase()) ||
      payment.paymentMethod.toLowerCase().includes(search.toLowerCase()) ||
      payment.paymentType.toLowerCase().includes(search.toLowerCase())
    );
  });

  // Open create form
  const openCreateForm = () => {
    setEditingId(null);
    setForm({
      ...initialForm,
      paymentDate: new Date().toISOString().split("T")[0],
    });
    setModalError("");
    setShowForm(true);
  };

  // Open edit form
  const openEditForm = (payment: Payment) => {
    setEditingId(payment._id);
    setForm({
      project: payment.project?._id || "",
      amount: String(payment.amount),
      paymentDate: payment.paymentDate.split("T")[0],
      paymentMethod: payment.paymentMethod,
      paymentType: payment.paymentType,
      notes: payment.notes || "",
    });
    setModalError("");
    setShowForm(true);
  };

  // Save payment
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setModalError("");

    try {
      const url = editingId ? `/api/payments/${editingId}` : "/api/payments";

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount),
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Unable to save payment");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(initialForm);

      await fetchData();
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete payment
  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this payment?")) {
      return;
    }

    try {
      const response = await fetch(`/api/payments/${id}`, {
        method: "DELETE",
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Unable to delete payment");
      }

      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <AppShell>
      {/* Back button */}
      <div className="mb-4">
        <BackButton fallbackHref="/" />
      </div>

      {/* Page heading */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
          <p className="mt-1 text-sm text-gray-500">
            Track payments and monitor your project earnings.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700"
        >
          <Plus size={18} />
          Add Payment
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Total Received</p>
            <Wallet className="text-green-600" size={21} />
          </div>
          <h2 className="mt-3 text-2xl font-bold text-gray-900">
            {formatCurrency(totalReceived)}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Total Project Budget</p>
            <IndianRupee className="text-blue-600" size={21} />
          </div>
          <h2 className="mt-3 text-2xl font-bold text-gray-900">
            {formatCurrency(totalProjectBudget)}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Outstanding</p>
            <Receipt className="text-orange-500" size={21} />
          </div>
          <h2 className="mt-3 text-2xl font-bold text-gray-900">
            {formatCurrency(outstanding)}
          </h2>
        </div>
      </div>

      {/* Monthly & Project Breakdown */}
      <div className="mb-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payments Received by Month */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900">
            Payments Received by Month
          </h2>
          <p className="mt-1 mb-4 text-sm text-gray-500">
            Monthly breakdown of recorded earnings
          </p>

          {monthlySummary.length === 0 ? (
            <p className="text-sm text-gray-500 py-4">
              No monthly payment data available yet.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {monthlySummary.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-gray-900">{item.label}</p>
                    <p className="text-xs text-gray-500">
                      {item.count} payment{item.count === 1 ? "" : "s"}
                    </p>
                  </div>
                  <span className="font-semibold text-green-700">
                    {formatCurrency(item.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payment History by Project */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900">
            Payment Summary by Project
          </h2>
          <p className="mt-1 mb-4 text-sm text-gray-500">
            Budget, received total, and remaining balance per project
          </p>

          {projectSummaries.length === 0 ? (
            <p className="text-sm text-gray-500 py-4">No projects found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-3 py-2.5">Project</th>
                    <th className="px-3 py-2.5">Budget</th>
                    <th className="px-3 py-2.5">Paid</th>
                    <th className="px-3 py-2.5">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {projectSummaries.map((proj) => (
                    <tr key={proj._id} className="hover:bg-gray-50">
                      <td className="px-3 py-2.5 font-medium">
                        <Link
                          href={`/projects/${proj._id}`}
                          className="text-gray-900 hover:text-green-700"
                        >
                          {proj.title}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-gray-600 whitespace-nowrap">
                        {formatCurrency(proj.budget)}
                      </td>
                      <td className="px-3 py-2.5 text-green-700 font-medium whitespace-nowrap">
                        {formatCurrency(proj.totalPaid)}
                      </td>
                      <td className="px-3 py-2.5 text-orange-600 font-medium whitespace-nowrap">
                        {formatCurrency(proj.remaining)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Payment history */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-gray-900">Payment History</h2>
            <p className="mt-1 text-sm text-gray-500">
              {filteredPayments.length} payment records
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              placeholder="Search payments..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Loading payments...
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-10 text-center">
            <Receipt className="mx-auto mb-3 text-gray-300" size={36} />
            <p className="font-medium text-gray-700">No payments found</p>
            <p className="mt-1 text-sm text-gray-500">
              Add your first payment to start tracking earnings.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Project</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Method</th>
                  <th className="px-5 py-4">Type</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredPayments.map((payment) => (
                  <tr key={payment._id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {payment.project?._id ? (
                        <Link
                          href={`/projects/${payment.project._id}`}
                          className="hover:text-green-700"
                        >
                          {payment.project.title}
                        </Link>
                      ) : (
                        "Project unavailable"
                      )}
                    </td>
                    <td className="px-5 py-4 font-semibold text-green-700">
                      {formatCurrency(payment.amount)}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {new Date(payment.paymentDate).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {payment.paymentMethod}
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                        {payment.paymentType}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(payment)}
                          className="rounded-md p-2 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                          title="Edit payment"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(payment._id)}
                          className="rounded-md p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                          title="Delete payment"
                        >
                          <Trash2 size={17} />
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

      {/* Add/Edit payment modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="max-h-[90vh] w-full max-w-lg flex flex-col overflow-hidden rounded-xl bg-white shadow-xl my-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 shrink-0">
              <h2 className="text-lg font-bold text-gray-900">
                {editingId ? "Edit Payment" : "Add New Payment"}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowForm(false)}
                className="rounded-md p-2 text-gray-500 hover:bg-gray-100"
                title="Close form"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col flex-1 min-h-0"
            >
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Project *
                  </label>
                  <select
                    required
                    value={form.project}
                    onChange={(e) =>
                      setForm({ ...form, project: e.target.value })
                    }
                    className={inputClass}
                  >
                    <option value="">Select project</option>
                    {projects.map((project) => (
                      <option key={project._id} value={project._id}>
                        {project.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) =>
                      setForm({ ...form, amount: e.target.value })
                    }
                    placeholder="Enter amount"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Payment Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.paymentDate}
                    onChange={(e) =>
                      setForm({ ...form, paymentDate: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Payment Method *
                    </label>
                    <select
                      value={form.paymentMethod}
                      onChange={(e) =>
                        setForm({ ...form, paymentMethod: e.target.value })
                      }
                      className={inputClass}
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
                      value={form.paymentType}
                      onChange={(e) =>
                        setForm({ ...form, paymentType: e.target.value })
                      }
                      className={inputClass}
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
                    rows={3}
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                    placeholder="Optional payment details..."
                    className={inputClass}
                  />
                </div>

                {modalError && (
                  <p className="text-sm text-red-600">{modalError}</p>
                )}
              </div>

              <div className="flex justify-end gap-3 p-5 border-t border-gray-200 bg-white shrink-0">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-green-600 px-5 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Payment"
                      : "Save Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
