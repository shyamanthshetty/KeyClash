import Link from "next/link";
import { Suspense } from "react";
import { LandingClient } from "@/components/home/LandingClient";
import { HeaderAuthNav } from "@/components/ui/HeaderAuthNav";
import { KeyClashLogoMark } from "@/components/ui/KeyClashLogoMark";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <header className="border-b border-[#2E302C] bg-[#191A18]">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between gap-6 px-6 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <KeyClashLogoMark />
            <span className="font-headline text-[22px] tracking-wide text-[#F2F1ED] uppercase">
              KEYCLASH
            </span>
          </Link>

          <Suspense
            fallback={
              <div className="h-7 w-40 rounded border border-[#2E302C] bg-[#1E201D]" />
            }
          >
            <HeaderAuthNav showPractice />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-12 sm:px-8">
        <LandingClient />
      </main>

      <footer className="border-t border-[#2E302C] bg-[#191A18]">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4 font-mono text-[11px] text-[#91918E] sm:px-8">
          <span>KEYCLASH · CALIBRATED TYPING ARENA</span>
          <span>
            Stores display name, WPM/accuracy, and keystroke timings for anti-cheat
            verification.
          </span>
        </div>
      </footer>
    </div>
  );
}
