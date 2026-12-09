"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  User as UserIcon,
  Sliders,
  Lock,
  Database,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  LogOut,
  Save,
} from "lucide-react";

import AppShell from "@/frontend/components/AppShell";
import BackButton from "@/frontend/components/BackButton";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600";

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Profile form
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    businessName: "",
    phone: "",
    title: "Freelancer",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Preferences form
  const [preferences, setPreferences] = useState({
    defaultPaymentMethod: "UPI",
    defaultProjectPriority: "Medium",
    defaultHourlyRate: "0",
    taxRate: "0",
    invoicePrefix: "FH-",
    overdueReminders: true,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsFeedback, setPrefsFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Password form
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Database health check
  const [checkingDb, setCheckingDb] = useState(false);
  const [dbStatus, setDbStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      try {
        const res = await fetch("/api/settings");
        const result = await res.json().catch(() => null);

        if (res.status === 401) {
          router.push("/login");
          return;
        }

        if (!res.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load settings");
        }

        if (active) {
          const p = result.data.profile;
          const s = result.data.settings;
          setProfile({
            name: p.name || "",
            email: p.email || "",
            businessName: p.businessName || "",
            phone: p.phone || "",
            title: p.title || "Freelancer",
          });
          setPreferences({
            defaultPaymentMethod: s.defaultPaymentMethod || "UPI",
            defaultProjectPriority: s.defaultProjectPriority || "Medium",
            defaultHourlyRate: String(s.defaultHourlyRate ?? 0),
            taxRate: String(s.taxRate ?? 0),
            invoicePrefix: s.invoicePrefix || "FH-",
            overdueReminders: Boolean(s.overdueReminders ?? true),
          });
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : "Unable to load settings."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSettings();
    return () => {
      active = false;
    };
  }, [router]);

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savingProfile) return;

    setSavingProfile(true);
    setProfileFeedback(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "profile", ...profile }),
      });

      const result = await res.json().catch(() => null);
      if (!res.ok || !result?.success) {
        throw new Error(result?.message || "Failed to update profile");
      }

      setProfileFeedback({
        ok: true,
        message: result.message || "Profile updated successfully.",
      });
      router.refresh();
    } catch (err) {
      setProfileFeedback({
        ok: false,
        message:
          err instanceof Error ? err.message : "Unable to update profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePreferences = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savingPrefs) return;

    setSavingPrefs(true);
    setPrefsFeedback(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "preferences",
          ...preferences,
          defaultHourlyRate: Number(preferences.defaultHourlyRate || 0),
          taxRate: Number(preferences.taxRate || 0),
        }),
      });

      const result = await res.json().catch(() => null);
      if (!res.ok || !result?.success) {
        throw new Error(result?.message || "Failed to save preferences");
      }

      setPrefsFeedback({
        ok: true,
        message: result.message || "Workspace preferences saved.",
      });
    } catch (err) {
      setPrefsFeedback({
        ok: false,
        message:
          err instanceof Error ? err.message : "Unable to save preferences.",
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savingPassword) return;

    if (passwords.newPassword.length < 6) {
      setPasswordFeedback({
        ok: false,
        message: "New password must be at least 6 characters long.",
      });
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordFeedback({
        ok: false,
        message: "New passwords do not match.",
      });
      return;
    }

    setSavingPassword(true);
    setPasswordFeedback(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "password",
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      });

      const result = await res.json().catch(() => null);
      if (!res.ok || !result?.success) {
        throw new Error(result?.message || "Failed to change password");
      }

      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setPasswordFeedback({
        ok: true,
        message: result.message || "Password updated successfully.",
      });
    } catch (err) {
      setPasswordFeedback({
        ok: false,
        message:
          err instanceof Error ? err.message : "Unable to change password.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const checkDatabase = async () => {
    setCheckingDb(true);
    setDbStatus(null);
    try {
      const res = await fetch("/api/test-db");
      const result = await res.json().catch(() => null);
      if (!res.ok || !result?.success) {
        setDbStatus({
          ok: false,
          message: result?.message || "Database connection failed",
        });
      } else {
        setDbStatus({
          ok: true,
          message: result.message || "MongoDB connected successfully!",
        });
      }
    } catch {
      setDbStatus({
        ok: false,
        message: "Unable to reach database health endpoint.",
      });
    } finally {
      setCheckingDb(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <AppShell>
      <div className="mb-4">
        <BackButton fallbackHref="/" />
      </div>

      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="mt-2 text-sm text-gray-500">
            Manage your account profile, workspace defaults, security, and database health.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 w-fit"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading settings...</p>
      ) : loadError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {loadError}
        </div>
      ) : (
        <div className="grid gap-6 max-w-3xl">
          {/* 1. Profile Settings */}
          <form
            onSubmit={handleSaveProfile}
            className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-3 pb-2 border-b border-gray-100">
              <div className="rounded-lg bg-green-50 p-2 text-green-700">
                <UserIcon size={20} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Profile Information
                </h2>
                <p className="text-sm text-gray-500">
                  Update your personal and business contact details.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={profile.name}
                  onChange={(e) =>
                    setProfile({ ...profile, name: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={profile.email}
                  onChange={(e) =>
                    setProfile({ ...profile, email: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Business / Studio Name
                </label>
                <input
                  type="text"
                  value={profile.businessName}
                  onChange={(e) =>
                    setProfile({ ...profile, businessName: e.target.value })
                  }
                  placeholder="e.g. Studio Pixel"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) =>
                    setProfile({ ...profile, phone: e.target.value })
                  }
                  placeholder="+91 9876543210"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role / Title
                </label>
                <input
                  type="text"
                  value={profile.title}
                  onChange={(e) =>
                    setProfile({ ...profile, title: e.target.value })
                  }
                  placeholder="Freelancer"
                  className={inputClass}
                />
              </div>
            </div>

            {profileFeedback && (
              <p
                className={`text-sm ${
                  profileFeedback.ok ? "text-green-700" : "text-red-600"
                }`}
              >
                {profileFeedback.message}
              </p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                <Save size={16} />
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>

          {/* 2. Workspace Preferences */}
          <form
            onSubmit={handleSavePreferences}
            className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-3 pb-2 border-b border-gray-100">
              <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                <Sliders size={20} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Workspace & Billing Preferences
                </h2>
                <p className="text-sm text-gray-500">
                  Defaults applied across projects, tasks, and payments (INR / ₹).
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Default Payment Method
                </label>
                <select
                  value={preferences.defaultPaymentMethod}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      defaultPaymentMethod: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  {["Cash", "UPI", "Bank Transfer", "Card", "Other"].map(
                    (m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Default Project Priority
                </label>
                <select
                  value={preferences.defaultProjectPriority}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      defaultProjectPriority: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Default Hourly Rate (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={preferences.defaultHourlyRate}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      defaultHourlyRate: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Default Tax / GST Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={preferences.taxRate}
                  onChange={(e) =>
                    setPreferences({ ...preferences, taxRate: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reference / Invoice Prefix
                </label>
                <input
                  type="text"
                  value={preferences.invoicePrefix}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      invoicePrefix: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>

              <div className="flex items-center pt-6">
                <label className="inline-flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.overdueReminders}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        overdueReminders: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-600"
                  />
                  <span>Highlight overdue task reminders</span>
                </label>
              </div>
            </div>

            {prefsFeedback && (
              <p
                className={`text-sm ${
                  prefsFeedback.ok ? "text-green-700" : "text-red-600"
                }`}
              >
                {prefsFeedback.message}
              </p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingPrefs}
                className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                <Save size={16} />
                {savingPrefs ? "Saving..." : "Save Preferences"}
              </button>
            </div>
          </form>

          {/* 3. Change Password */}
          <form
            onSubmit={handleChangePassword}
            className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-3 pb-2 border-b border-gray-100">
              <div className="rounded-lg bg-orange-50 p-2 text-orange-600">
                <Lock size={20} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Security & Password
                </h2>
                <p className="text-sm text-gray-500">
                  Update your account password.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Password *
                </label>
                <input
                  type="password"
                  required
                  value={passwords.currentPassword}
                  onChange={(e) =>
                    setPasswords({
                      ...passwords,
                      currentPassword: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  New Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwords.newPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, newPassword: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm New Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwords.confirmPassword}
                  onChange={(e) =>
                    setPasswords({
                      ...passwords,
                      confirmPassword: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            {passwordFeedback && (
              <p
                className={`text-sm ${
                  passwordFeedback.ok ? "text-green-700" : "text-red-600"
                }`}
              >
                {passwordFeedback.message}
              </p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                <Lock size={16} />
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>

          {/* 4. Database Health */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-green-50 p-2.5 text-green-700">
                  <Database size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Database Connection
                  </h2>
                  <p className="text-sm text-gray-500">
                    Verify connectivity to MongoDB Atlas.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={checkDatabase}
                disabled={checkingDb}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 w-fit"
              >
                <RefreshCw
                  size={16}
                  className={checkingDb ? "animate-spin" : ""}
                />
                {checkingDb ? "Checking..." : "Test Connection"}
              </button>
            </div>

            {dbStatus && (
              <div
                className={`mt-5 flex items-center gap-2.5 rounded-lg border p-3.5 text-sm ${
                  dbStatus.ok
                    ? "border-green-200 bg-green-50 text-green-800"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {dbStatus.ok ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <AlertCircle size={18} />
                )}
                <span>{dbStatus.message}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
