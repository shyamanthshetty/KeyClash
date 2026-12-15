import { desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { requireAdminOrRedirect } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { challenges, invitees } from "@/lib/db/schema";

function getDisplayStatus(status: "active" | "closed", deadline: Date) {
  if (status === "closed") {
    return {
      label: "CLOSED",
      className: "border-[#2E302C] bg-[#222420] text-[#91918E]",
    };
  }
  if (deadline.getTime() <= Date.now()) {
    return {
      label: "EXPIRED",
      className: "border-[#FF5500]/40 bg-[#FF5500]/10 text-[#FF5500]",
    };
  }
  return {
    label: "ACTIVE",
    className: "border-[#2EE59D]/40 bg-[#2EE59D]/10 text-[#2EE59D]",
  };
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

  return (
    <>
      <AdminHeader email={admin.email} role={admin.role} activeNav="challenges" />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-6 py-10">
        <div className="flex items-center justify-between border-b border-[#2E302C] pb-4">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase tabular-nums">
              CONTROL CENTER · {rows.length} CHALLENGE{rows.length === 1 ? "" : "S"}
            </div>
            <h1 className="mt-1 font-display text-3xl tracking-wide text-[#F2F1ED]">
              CHALLENGES
            </h1>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="rounded border border-dashed border-[#2E302C] bg-[#1E201D] p-12 text-center">
            <p className="text-sm text-[#91918E]">No challenges created yet.</p>
            <Link
              href="/admin/challenges/new"
              className="mt-4 inline-block rounded bg-[#FF5500] px-5 py-2.5 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase hover:bg-[#ff6a1f]"
            >
              CREATE FIRST CHALLENGE
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden border border-[#2E302C] bg-[#1E201D]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#2E302C] bg-[#222420] font-mono text-[11px] tracking-[0.1em] text-[#91918E] uppercase">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Title</th>
                    <th className="px-5 py-3.5 font-semibold">Format</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold">Deadline</th>
                    <th className="px-5 py-3.5 font-semibold">Invitees</th>
                    <th className="px-5 py-3.5 font-semibold">Attempts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E302C]">
                  {rows.map((challenge) => {
                    const badge = getDisplayStatus(challenge.status, challenge.deadline);
                    return (
                      <tr
                        key={challenge.id}
                        className="transition-colors duration-80 hover:bg-[#222420]"
                      >
                        <td className="px-5 py-4 font-semibold text-[#F2F1ED]">
                          <Link
                            href={`/admin/challenges/${challenge.id}`}
                            className="hover:text-[#FF5500]"
                          >
                            {challenge.title}
                          </Link>
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-[#F2F1ED] uppercase tabular-nums">
                          {challenge.mode === "time"
                            ? `${challenge.amount}S`
                            : `${challenge.amount} WORDS`}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-[#91918E] tabular-nums">
                          {challenge.deadline.toLocaleString("en-US", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </td>
                        <td className="px-5 py-4 font-mono text-[#F2F1ED] tabular-nums">
                          {challenge.inviteeCount}
                        </td>
                        <td className="px-5 py-4 font-mono text-[#91918E] tabular-nums">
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
      </main>
    </>
  );
}

export default function AdminPage() {
  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <Suspense
        fallback={
          <div className="p-10 font-mono text-xs text-[#91918E] uppercase">
            LOADING ADMIN...
          </div>
        }
      >
        <AdminDashboardContent />
      </Suspense>
    </div>
  );
}
