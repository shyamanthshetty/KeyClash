import { desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/auth";
import { requireAdminOrRedirect } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { challenges, invitees } from "@/lib/db/schema";

function getDisplayStatus(status: "active" | "closed", deadline: Date) {
  if (status === "closed") {
    return { label: "Closed", className: "border-zinc-700 bg-zinc-800 text-zinc-300" };
  }
  if (deadline.getTime() <= Date.now()) {
    return { label: "Expired", className: "border-amber-500/30 bg-amber-500/10 text-amber-300" };
  }
  return { label: "Active", className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" };
}

async function AdminDashboardContent() {
  const admin = await requireAdminOrRedirect();
  const db = getDb();

  const rows = await db
    .select({
      id: challenges.id,
      title: challenges.title,
      mode: challenges.mode,
      amount: challenges.amount,
      deadline: challenges.deadline,
      maxAttempts: challenges.maxAttempts,
      status: challenges.status,
      createdAt: challenges.createdAt,
      inviteeCount: sql<number>`cast(count(${invitees.id}) as int)`,
    })
    .from(challenges)
    .leftJoin(invitees, eq(invitees.challengeId, challenges.id))
    .groupBy(challenges.id)
    .orderBy(desc(challenges.createdAt));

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

        <div className="flex items-center gap-3">
          <Link
            href="/admin/challenges/new"
            className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
          >
            + New Challenge
          </Link>
          <form action={handleSignOut}>
            <button
              type="submit"
              className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Challenges ({rows.length})</h2>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-10 text-center">
            <p className="text-sm text-zinc-400">No challenges created yet.</p>
            <Link
              href="/admin/challenges/new"
              className="mt-4 inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
            >
              Create your first challenge
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 bg-zinc-900 text-xs uppercase tracking-wider text-zinc-400">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Title</th>
                    <th className="px-5 py-3.5 font-medium">Format</th>
                    <th className="px-5 py-3.5 font-medium">Status</th>
                    <th className="px-5 py-3.5 font-medium">Deadline</th>
                    <th className="px-5 py-3.5 font-medium">Invitees</th>
                    <th className="px-5 py-3.5 font-medium">Attempts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {rows.map((challenge) => {
                    const badge = getDisplayStatus(challenge.status, challenge.deadline);
                    return (
                      <tr
                        key={challenge.id}
                        className="transition-colors hover:bg-zinc-800/40"
                      >
                        <td className="px-5 py-4 font-medium text-white">
                          <Link
                            href={`/admin/challenges/${challenge.id}`}
                            className="hover:text-amber-300"
                          >
                            {challenge.title}
                          </Link>
                        </td>
                        <td className="px-5 py-4 text-zinc-300">
                          {challenge.mode === "time"
                            ? `${challenge.amount}s`
                            : `${challenge.amount} words`}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-zinc-400">
                          {challenge.deadline.toLocaleString("en-US", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </td>
                        <td className="px-5 py-4 font-mono text-zinc-200">
                          {challenge.inviteeCount}
                        </td>
                        <td className="px-5 py-4 font-mono text-zinc-400">
                          {challenge.maxAttempts}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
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
