"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import {
  Mail,
  Phone,
  Building2,
  CalendarDays,
  FolderKanban,
  Pencil,
  Loader2,
  X,
} from "lucide-react";

import AppShell from "@/components/common/AppShell";
import BackButton from "@/components/common/BackButton";

interface Client {
  _id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes?: string;
  status: "Active" | "Inactive";
  createdAt?: string;
}

interface ClientProject {
  _id: string;
  title: string;
  status: string;
  priority: string;
  budget: number;
  deadline: string;
}

function ClientDetailsContent() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

  const [client, setClient] = useState<Client | null>(null);
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Edit client modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    notes: "",
    status: "Active" as "Active" | "Inactive",
  });

  // Fetch individual client and their projects
  useEffect(() => {
    let active = true;

    const fetchClientAndProjects = async () => {
      try {
        const [clientRes, projectsRes] = await Promise.all([
          fetch(`/api/clients/${id}`),
          fetch(`/api/projects?clientId=${id}`),
        ]);

        const clientResult = await clientRes.json().catch(() => null);
        const projectsResult = await projectsRes.json().catch(() => null);

        if (!clientRes.ok || !clientResult?.success) {
          throw new Error(clientResult?.message || "Failed to fetch client");
        }

        if (active) {
          setClient(clientResult.data);
          if (projectsRes.ok && projectsResult?.success) {
            setProjects(projectsResult.data || []);
          }
        }
      } catch (err) {
        console.error("Client details error:", err);
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load client details."
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    if (id) fetchClientAndProjects();
    return () => {
      active = false;
    };
  }, [id]);

  const openEditModal = () => {
    if (!client) return;
    setFormData({
      name: client.name,
      email: client.email,
      phone: client.phone,
      company: client.company || "",
      notes: client.notes || "",
      status: client.status,
    });
    setEditError("");
    setShowEditModal(true);
  };

  const handleUpdateClient = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSaving) return;

    try {
      setIsSaving(true);
      setEditError("");

      const response = await fetch(`/api/clients/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to update client");
      }

      setClient(result.data);
      setShowEditModal(false);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Unable to update client."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  const totalProjectBudget = projects.reduce(
    (sum, p) => sum + (Number(p.budget) || 0),
    0
  );

  return (
    <AppShell>
      {/* Back Button */}
      <div className="mb-6">
        <BackButton fallbackHref="/clients" />
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-24 gap-3 text-gray-500">
          <Loader2 size={20} className="animate-spin" />
          Loading client details...
        </div>
      )}

      {/* Error */}
      {!isLoading && error && (
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center">
          <p className="text-red-600 mb-4">{error}</p>

          <button
            type="button"
            onClick={() => router.push("/clients")}
            className="text-sm text-green-700 font-medium hover:underline"
          >
            Return to Clients
          </button>
        </div>
      )}

      {/* Client Details */}
      {!isLoading && client && (
        <>
          {/* Page Heading */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Client Details
              </h1>

              <p className="text-sm text-gray-500 mt-2">
                View and manage client information.
              </p>
            </div>

            <span
              className={`w-fit px-4 py-2 rounded-full text-sm font-medium ${
                client.status === "Active"
                  ? "bg-green-100 text-green-700"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              {client.status}
            </span>
          </div>

          {/* Profile Card */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="w-16 h-16 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-2xl font-bold shrink-0">
                {client.name.charAt(0).toUpperCase()}
              </div>

              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-bold text-gray-900">
                  {client.name}
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  {client.company || "No company added"}
                </p>
              </div>

              <button
                type="button"
                onClick={openEditModal}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Pencil size={16} />
                Edit Client
              </button>
            </div>
          </div>

          {/* Contact Information */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">
              Contact Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-start gap-3">
                <div className="p-3 bg-green-50 text-green-700 rounded-lg">
                  <Mail size={19} />
                </div>

                <div>
                  <p className="text-xs text-gray-500">Email Address</p>
                  <p className="text-sm font-medium text-gray-900 mt-1 break-all">
                    {client.email}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-3 bg-green-50 text-green-700 rounded-lg">
                  <Phone size={19} />
                </div>

                <div>
                  <p className="text-xs text-gray-500">Phone Number</p>
                  <p className="text-sm font-medium text-gray-900 mt-1">
                    {client.phone}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-3 bg-green-50 text-green-700 rounded-lg">
                  <Building2 size={19} />
                </div>

                <div>
                  <p className="text-xs text-gray-500">Company</p>
                  <p className="text-sm font-medium text-gray-900 mt-1">
                    {client.company || "Not provided"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-3 bg-green-50 text-green-700 rounded-lg">
                  <CalendarDays size={19} />
                </div>

                <div>
                  <p className="text-xs text-gray-500">Client Since</p>
                  <p className="text-sm font-medium text-gray-900 mt-1">
                    {client.createdAt
                      ? new Date(client.createdAt).toLocaleDateString("en-IN")
                      : "Not available"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Notes</h3>

            <p className="text-sm text-gray-600 whitespace-pre-line">
              {client.notes || "No notes have been added for this client."}
            </p>
          </div>

          {/* Project History */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
              <div className="flex items-center gap-3">
                <FolderKanban size={20} className="text-green-700" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Project History ({projects.length})
                </h3>
              </div>

              {projects.length > 0 && (
                <p className="text-sm text-gray-600">
                  Total Budget:{" "}
                  <span className="font-semibold text-gray-900">
                    {formatCurrency(totalProjectBudget)}
                  </span>
                </p>
              )}
            </div>

            {projects.length === 0 ? (
              <p className="text-sm text-gray-500">
                No projects associated with this client yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Project</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Deadline</th>
                      <th className="px-4 py-3">Budget</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {projects.map((project) => (
                      <tr key={project._id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">
                          <Link
                            href={`/projects/${project._id}`}
                            className="text-gray-900 hover:text-green-700"
                          >
                            {project.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                            {project.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {project.priority}
                        </td>
                        <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                          {new Date(project.deadline).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                          {formatCurrency(project.budget)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Edit Client Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden rounded-xl shadow-xl my-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 shrink-0">
              <h2 className="text-xl font-semibold text-gray-900">
                Edit Client
              </h2>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setShowEditModal(false)}
                aria-label="Close modal"
                className="text-gray-400 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleUpdateClient}
              className="flex flex-col flex-1 min-h-0"
            >
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Client Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-600"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-600"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Company
                    </label>
                    <input
                      type="text"
                      value={formData.company}
                      onChange={(e) =>
                        setFormData({ ...formData, company: e.target.value })
                      }
                      className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          status: e.target.value as "Active" | "Inactive",
                        })
                      }
                      className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-600"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes
                  </label>
                  <textarea
                    rows={3}
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-600"
                  />
                </div>

                {editError && (
                  <p className="text-sm text-red-600">{editError}</p>
                )}
              </div>

              <div className="flex justify-end gap-3 p-5 border-t border-gray-100 bg-white shrink-0">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2.5 rounded-lg bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white text-sm font-medium"
                >
                  {isSaving ? "Saving..." : "Update Client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function ClientDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 p-8 text-sm text-gray-500">
          Loading client details...
        </div>
      }
    >
      <ClientDetailsContent />
    </Suspense>
  );
}
