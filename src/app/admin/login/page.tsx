import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";

export default function AdminLoginPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950 px-6 py-16 text-zinc-100">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400 font-mono text-lg font-bold text-zinc-950">
            K
          </span>
          <div>
            <h1 className="text-xl font-bold text-white">KeyClash Admin</h1>
            <p className="text-xs text-zinc-400">Sign in to manage typing challenges</p>
          </div>
        </div>

        <Suspense fallback={<div className="py-6 text-sm text-zinc-400">Loading...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
