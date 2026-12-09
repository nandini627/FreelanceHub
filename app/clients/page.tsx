
"use client";

import { useEffect, useState, type FormEvent } from "react";

import {
  Search,
  Plus,
  Phone,
  Building2,
  Users,
  X,
  Pencil,
  Trash2,
} from "lucide-react";
import Link from "next/link";

import AppShell from "@/frontend/components/AppShell";
import BackButton from "@/frontend/components/BackButton";

// --------------------------------------------------
// 1. CLIENT TYPE
// --------------------------------------------------

interface Client {
  _id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes?: string;
  projects?: number;
  status: "Active" | "Inactive";
}

// --------------------------------------------------
// 2. CLIENTS PAGE COMPONENT
// --------------------------------------------------

export default function ClientsPage() {
  // Clients fetched from MongoDB
  const [clients, setClients] = useState<Client[]>([]);

  // Loading, saving and error states
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [deletingClientId, setDeletingClientId] = useState<string | null>(null);

  // Search input
  const [search, setSearch] = useState("");

  // Modal visibility
  const [isModalOpen, setIsModalOpen] = useState(false);

  // MongoDB ID of the client being edited
  const [editingClientId, setEditingClientId] = useState<string | null>(
    null
  );

  // Form input values
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    notes: "",
    status: "Active" as "Active" | "Inactive",
  });

  // --------------------------------------------------
  // 3. FETCH CLIENTS FROM MONGODB
  // --------------------------------------------------

  useEffect(() => {
    const fetchClients = async () => {
      try {
        setIsLoading(true);
        setError("");

        const response = await fetch("/api/clients");

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch clients");
        }

        setClients(result.data);
      } catch (error) {
        console.error("Fetch clients error:", error);

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load clients."
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchClients();
  }, []);

  // --------------------------------------------------
  // 4. RESET FORM
  // --------------------------------------------------

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      company: "",
      notes: "",
      status: "Active",
    });

    setEditingClientId(null);
  };

  // --------------------------------------------------
  // 5. OPEN ADD CLIENT MODAL
  // --------------------------------------------------

  const openAddModal = () => {
    resetForm();
    setModalError("");
    setIsModalOpen(true);
  };

  // --------------------------------------------------
  // 6. ADD CLIENT TO MONGODB
  // --------------------------------------------------

  const handleAddClient = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSaving) return;

    try {
      setIsSaving(true);
      setModalError("");

      const response = await fetch("/api/clients", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to add client");
      }

      // Add the actual MongoDB document to the UI
      setClients((prevClients) => [...prevClients, result.data]);

      // Close modal and clear form
      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      console.error("Add client error:", err);

      setModalError(
        err instanceof Error
          ? err.message
          : "Unable to add client."
      );
    } finally {
      setIsSaving(false);
    }
  };

  // --------------------------------------------------
  // 7. EDIT CLIENT
  // --------------------------------------------------

  const handleEditClient = (client: Client) => {
    setEditingClientId(client._id);

    setFormData({
      name: client.name,
      email: client.email,
      phone: client.phone,
      company: client.company,
      notes: client.notes || "",
      status: client.status,
    });

    setModalError("");
    setIsModalOpen(true);
  };

  // --------------------------------------------------
  // 8. UPDATE CLIENT
  // --------------------------------------------------

  const handleUpdateClient = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingClientId || isSaving) return;

    try {
      setIsSaving(true);
      setModalError("");

      const response = await fetch(`/api/clients/${editingClientId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to update client");
      }

      // Update the UI with the document returned by MongoDB
      setClients((prevClients) =>
        prevClients.map((client) =>
          client._id === editingClientId ? result.data : client
        )
      );

      // Close modal and reset form
      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      console.error("Update client error:", err);

      setModalError(
        err instanceof Error
          ? err.message
          : "Unable to update client."
      );
    } finally {
      setIsSaving(false);
    }
  };


  // --------------------------------------------------
  // 9. DELETE CLIENT
  // CURRENTLY LOCAL STATE ONLY
  // --------------------------------------------------

 
const handleDeleteClient = async (id: string) => {
  const confirmed = window.confirm(
    "Are you sure you want to permanently delete this client?"
  );

  if (!confirmed) return;

  try {
    setDeletingClientId(id);
    setError("");

    const response = await fetch(`/api/clients/${id}`, {
      method: "DELETE",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to delete client");
    }

    // Remove the deleted client from the UI
    setClients((prevClients) =>
      prevClients.filter((client) => client._id !== id)
    );
  } catch (error) {
    console.error("Delete client error:", error);

    setError(
      error instanceof Error
        ? error.message
        : "Unable to delete client."
    );
  } finally {
    setDeletingClientId(null);
  }
};

  // --------------------------------------------------
  // 10. SEARCH CLIENTS
  // --------------------------------------------------

  const filteredClients = clients.filter((client) => {
    const searchValue = search.toLowerCase();

    return (
      client.name.toLowerCase().includes(searchValue) ||
      client.email.toLowerCase().includes(searchValue) ||
      (client.company || "").toLowerCase().includes(searchValue) ||
      (client.phone || "").toLowerCase().includes(searchValue)
    );
  });

  // --------------------------------------------------
  // 11. PAGE UI
  // --------------------------------------------------

  return (
    <AppShell>
      {/* BACK BUTTON & PAGE HEADING */}
      <div className="mb-4">
        <BackButton fallbackHref="/" />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Clients
              </h1>

              <p className="text-sm text-gray-500 mt-2">
                Manage your clients and their project relationships.
              </p>
            </div>

            <button
              type="button"
              onClick={openAddModal}
              className="flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              <Plus size={18} />
              Add Client
            </button>
          </div>

          {/* CLIENT SUMMARY CARD */}

          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-green-50 text-green-700">
                <Users size={22} />
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Total Clients
                </p>

                <h2 className="text-2xl font-bold text-gray-900 mt-1">
                  {clients.length}
                </h2>
              </div>
            </div>
          </div>

          {/* CLIENT TABLE CONTAINER */}

          <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
            {/* SEARCH BAR */}

            <div className="p-5 border-b border-gray-200">
              <div className="relative max-w-md">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="text"
                  placeholder="Search by name, email or company..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-white text-gray-900 border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-sm placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600"
                />
              </div>
            </div>

            {/* ERROR MESSAGE */}

            {error && !isModalOpen && (
              <div className="mx-5 mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* CLIENT TABLE */}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                  <tr>
                    <th className="px-6 py-4 font-medium">Client</th>
                    <th className="px-6 py-4 font-medium">Contact</th>
                    <th className="px-6 py-4 font-medium">Company</th>
                    <th className="px-6 py-4 font-medium">Projects</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 font-medium">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {/* LOADING STATE */}

                  {isLoading && (
                    <tr>
                      <td
                        colSpan={6}
                        className="text-center py-12 text-sm text-gray-500"
                      >
                        Loading clients...
                      </td>
                    </tr>
                  )}

                  {/* CLIENT ROWS */}

                  {!isLoading &&
                    filteredClients.map((client) => (
                      <tr
                        key={client._id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        {/* CLIENT NAME AND EMAIL */}

                        <td className="px-6 py-5">
                         <Link
  href={`/clients/${client._id}`}
  className="font-medium text-sm text-gray-900 hover:text-green-700 transition-colors"
>
  {client.name}
</Link>

                          <p className="text-xs text-gray-500 mt-1">
                            {client.email}
                          </p>
                        </td>

                        {/* PHONE NUMBER */}

                        <td className="px-6 py-5 text-sm text-gray-600">
                          <div className="flex items-center gap-2">
                            <Phone
                              size={14}
                              className="text-gray-400"
                            />
                            {client.phone}
                          </div>
                        </td>

                        {/* COMPANY */}

                        <td className="px-6 py-5 text-sm text-gray-600">
                          <div className="flex items-center gap-2">
                            <Building2
                              size={15}
                              className="text-gray-400"
                            />
                            {client.company}
                          </div>
                        </td>

                        {/* PROJECT COUNT */}

                        <td className="px-6 py-5 text-sm text-gray-600">
                          {client.projects ?? 0}
                        </td>

                        {/* CLIENT STATUS */}

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex text-xs font-medium px-3 py-1 rounded-full ${
                              client.status === "Active"
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {client.status}
                          </span>
                        </td>

                        {/* EDIT AND DELETE ACTIONS */}

                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleEditClient(client)}
                              className="text-blue-600 hover:text-blue-800 transition-colors"
                              title="Edit Client"
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              type="button"
                              disabled={deletingClientId === client._id}
                              onClick={() =>
                                handleDeleteClient(client._id)
                              }
                              className="text-red-500 hover:text-red-700 disabled:opacity-40 transition-colors"
                              title="Delete Client"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                  {/* EMPTY STATE */}

                  {!isLoading &&
                    !error &&
                    filteredClients.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="text-center py-12 text-sm text-gray-500"
                        >
                          No clients found.
                        </td>
                      </tr>
                    )}
                </tbody>
              </table>
            </div>

            {/* TABLE FOOTER */}

            <div className="px-6 py-4 border-t border-gray-100">
              <p className="text-xs text-gray-500">
                Showing {filteredClients.length} of {clients.length} clients
              </p>
            </div>
          </div>

          {/* ADD / EDIT CLIENT MODAL */}

          {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
              <div className="bg-white w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden rounded-xl shadow-xl my-auto">
                {/* MODAL HEADER */}

                <div className="flex items-center justify-between p-6 border-b border-gray-200 shrink-0">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      {editingClientId !== null
                        ? "Edit Client"
                        : "Add New Client"}
                    </h2>

                    <p className="text-sm text-gray-500 mt-1">
                      Enter the client&apos;s information below.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      setIsModalOpen(false);
                      resetForm();
                      setModalError("");
                    }}
                    className="text-gray-400 hover:text-gray-700 disabled:opacity-50"
                    aria-label="Close modal"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* CLIENT FORM */}

                <form
                  onSubmit={
                    editingClientId !== null
                      ? handleUpdateClient
                      : handleAddClient
                  }
                  className="flex flex-col flex-1 min-h-0"
                >
                  <div className="p-6 space-y-4 overflow-y-auto flex-1">
                    {/* CLIENT NAME */}

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Client Name *
                      </label>

                      <input
                        type="text"
                        required
                        placeholder="Enter client name"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            name: e.target.value,
                          })
                        }
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600"
                      />
                    </div>

                    {/* EMAIL ADDRESS */}

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email Address *
                      </label>

                      <input
                        type="email"
                        required
                        placeholder="example@gmail.com"
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            email: e.target.value,
                          })
                        }
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600"
                      />
                    </div>

                    {/* PHONE NUMBER */}

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone Number *
                      </label>

                      <input
                        type="tel"
                        required
                        placeholder="+91 9876543210"
                        value={formData.phone}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            phone: e.target.value,
                          })
                        }
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600"
                      />
                    </div>

                    {/* COMPANY NAME & STATUS */}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Company Name
                        </label>

                        <input
                          type="text"
                          placeholder="Enter company name"
                          value={formData.company}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              company: e.target.value,
                            })
                          }
                          className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600"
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

                    {/* NOTES */}

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Notes
                      </label>

                      <textarea
                        rows={3}
                        placeholder="Optional notes about this client..."
                        value={formData.notes}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            notes: e.target.value,
                          })
                        }
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600"
                      />
                    </div>

                    {/* MODAL ERROR MESSAGE */}

                    {modalError && (
                      <p className="text-sm text-red-600">{modalError}</p>
                    )}
                  </div>

                  {/* MODAL ACTION BUTTONS */}

                  <div className="flex justify-end gap-3 p-5 border-t border-gray-100 bg-white shrink-0">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        setIsModalOpen(false);
                        resetForm();
                        setModalError("");
                      }}
                      className="px-4 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={isSaving}
                      className="px-4 py-2.5 rounded-lg bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white text-sm font-medium"
                    >
                      {isSaving
                        ? "Saving..."
                        : editingClientId !== null
                          ? "Update Client"
                          : "Save Client"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
    </AppShell>
  );
}
