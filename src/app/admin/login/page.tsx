import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";

export default function AdminLoginPage() {
  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <header className="border-b border-[#2E302C] bg-[#1E201D]">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#464744] bg-[#222420] font-mono text-sm font-bold text-[#FF5500]">
              K
            </span>
            <span className="font-display text-xl tracking-wider text-[#F2F1ED]">
              KEYCLASH
            </span>
          </Link>
          <Link
            href="/"
            className="font-mono text-xs font-semibold tracking-[0.08em] text-[#91918E] uppercase hover:text-[#F2F1ED]"
          >
            ← HOME
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-md rounded border border-[#2E302C] bg-[#1E201D] p-8">
          <div className="mb-6 border-b border-[#2E302C] pb-4">
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase">
              ADMIN ACCESS
            </div>
            <h1 className="mt-1 font-display text-2xl tracking-wide text-[#F2F1ED]">
              OPERATOR SIGN IN
            </h1>
          </div>

          <Suspense
            fallback={
              <div className="py-6 font-mono text-xs text-[#91918E] uppercase">
                LOADING...
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
