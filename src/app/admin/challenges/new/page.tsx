import Link from "next/link";
import { Suspense } from "react";
import { NewChallengeForm } from "@/components/admin/NewChallengeForm";
import { requireAdminOrRedirect } from "@/lib/auth";

async function NewChallengeContent() {
  await requireAdminOrRedirect();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/admin"
            className="text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200"
          >
            ← Back to Challenges
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-white">Create Challenge</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Configure the typing mode, deadline, and attempt limit. A unique deterministic
            seed will be generated automatically.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 sm:p-8">
        <NewChallengeForm />
      </div>
    </div>
  );
}

export default function NewChallengePage() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-950 text-zinc-100">
      <Suspense fallback={<div className="p-10 text-sm text-zinc-400">Loading...</div>}>
        <NewChallengeContent />
      </Suspense>
    </div>
  );
}
