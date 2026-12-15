import Link from "next/link";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { NewChallengeForm } from "@/components/admin/NewChallengeForm";
import { requireAdminOrRedirect } from "@/lib/auth";

async function NewChallengeContent() {
  const admin = await requireAdminOrRedirect();

  return (
    <>
      <AdminHeader email={admin.email} role={admin.role} activeNav="new" />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-10">
        <div>
          <Link
            href="/admin"
            className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[#91918E] uppercase hover:text-[#F2F1ED]"
          >
            ← BACK TO CHALLENGES
          </Link>
          <h1 className="mt-2 font-display text-3xl tracking-wide text-[#F2F1ED]">
            CREATE CHALLENGE
          </h1>
          <p className="mt-1 text-sm text-[#91918E]">
            Configure typing mode, deadline, and attempt limit. A deterministic seed is
            generated automatically.
          </p>
        </div>

        <div className="rounded border border-[#2E302C] bg-[#1E201D] p-6 sm:p-8">
          <NewChallengeForm />
        </div>
      </main>
    </>
  );
}

export default function NewChallengePage() {
  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <Suspense
        fallback={
          <div className="p-10 font-mono text-xs text-[#91918E] uppercase">
            LOADING...
          </div>
        }
      >
        <NewChallengeContent />
      </Suspense>
    </div>
  );
}
