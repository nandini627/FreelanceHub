import Link from "next/link";
import AppShell from "@/frontend/components/AppShell";
import BackButton from "@/frontend/components/BackButton";

export default function NotFound() {
  return (
    <AppShell>
      <div className="mb-4">
        <BackButton fallbackHref="/" />
      </div>

      <div className="mx-auto mt-12 max-w-md rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold text-green-700">404</p>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          The page you are looking for does not exist or may have been moved.
        </p>

        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-green-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-700"
        >
          Go to Dashboard
        </Link>
      </div>
    </AppShell>
  );
}
