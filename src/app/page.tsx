import Link from "next/link";
import { LandingClient } from "@/components/home/LandingClient";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      {/* Top Hardware Navigation */}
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

          <nav className="flex items-center gap-3 font-mono text-xs font-semibold tracking-[0.08em] uppercase">
            <Link
              href="/dev/typing"
              className="rounded px-3 py-1.5 text-[#91918E] transition-colors duration-80 hover:text-[#F2F1ED]"
            >
              PRACTICE
            </Link>
            <Link
              href="/admin"
              className="rounded border border-[#2E302C] bg-[#222420] px-3.5 py-1.5 text-[#F2F1ED] transition-colors duration-80 hover:border-[#FF5500]"
            >
              ADMIN
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col justify-center px-6 py-10">
        <LandingClient />
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#2E302C] bg-[#1E201D]">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-3 px-6 py-4 font-mono text-[11px] text-[#91918E]">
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
