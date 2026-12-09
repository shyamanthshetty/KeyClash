import { Suspense } from "react";
import { signOut } from "@/auth";
import { requireAdminOrRedirect } from "@/lib/auth";

async function AdminDashboardContent() {
  const admin = await requireAdminOrRedirect();

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/admin/login" });
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400 font-mono text-lg font-bold text-zinc-950">
            K
          </span>
          <div>
            <h1 className="text-xl font-bold text-white">KeyClash Admin</h1>
            <p className="text-xs text-zinc-400">
              Signed in as {admin.email} ({admin.role})
            </p>
          </div>
        </div>

        <form action={handleSignOut}>
          <button
            type="submit"
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
          >
            Sign out
          </button>
        </form>
      </header>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Challenges</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Admin authentication is active. Challenge creation and listing will be added in Phase 2.
        </p>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-950 text-zinc-100">
      <Suspense fallback={<div className="p-10 text-sm text-zinc-400">Loading admin...</div>}>
        <AdminDashboardContent />
      </Suspense>
    </div>
  );
}
