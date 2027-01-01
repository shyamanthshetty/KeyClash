import Link from "next/link";
import { Suspense } from "react";
import { SignupForm } from "@/components/auth/SignupForm";
import { KeyClashLogoMark } from "@/components/ui/KeyClashLogoMark";
import { LoadingPanel } from "@/components/ui/LoadingPanel";

export default function SignupPage() {
  const googleEnabled = Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
  );

  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <header className="border-b border-[#2E302C] bg-[#191A18]">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between px-6 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <KeyClashLogoMark />
            <span className="font-headline text-[22px] tracking-wide text-[#F2F1ED] uppercase">
              KEYCLASH
            </span>
          </Link>
          <Link
            href="/"
            className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase transition-colors duration-80 hover:text-[#F2F1ED]"
          >
            ← HOME
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-md rounded border border-[#2E302C] bg-[#1E201D] p-8">
          <div className="mb-6 border-b border-[#2E302C] pb-4">
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase">
              CONTESTANT PROFILE
            </div>
            <h1 className="mt-1 font-headline text-[28px] leading-[34px] tracking-wide text-[#F2F1ED] uppercase">
              CREATE ACCOUNT
            </h1>
            <p className="mt-1.5 font-sans text-xs text-[#91918E]">
              Track every run, missed keystroke, and get tagged in challenges.
            </p>
          </div>

          <Suspense fallback={<LoadingPanel label="LOADING..." />}>
            <SignupForm googleEnabled={googleEnabled} />
          </Suspense>

          <div className="mt-6 border-t border-[#2E302C] pt-4 text-center font-mono text-xs text-[#91918E]">
            ALREADY REGISTERED?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#FF5500] uppercase hover:underline"
            >
              SIGN IN
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
