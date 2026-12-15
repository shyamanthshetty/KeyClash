import Link from "next/link";
import { signOut } from "@/auth";

interface AdminHeaderProps {
  email: string;
  role: "superadmin" | "admin";
  activeNav?: "challenges" | "new";
}

export function AdminHeader({ email, role, activeNav }: AdminHeaderProps) {
  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/admin/login" });
  }

  return (
    <header className="border-b border-[#2E302C] bg-[#1E201D]">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#464744] bg-[#222420] font-mono text-sm font-bold text-[#FF5500]">
              K
            </span>
            <span className="font-display text-lg tracking-wider text-[#F2F1ED]">
              KEYCLASH
            </span>
          </Link>
          <span className="rounded border border-[#2E302C] bg-[#222420] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
            ADMIN · {role}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin"
            className={`rounded border px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase transition-colors duration-80 ${
              activeNav === "challenges"
                ? "border-[#FF5500] text-[#FF5500]"
                : "border-[#2E302C] bg-[#222420] text-[#91918E] hover:text-[#F2F1ED]"
            }`}
          >
            CHALLENGES
          </Link>
          <Link
            href="/admin/challenges/new"
            className={`rounded px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-[0.08em] uppercase transition-colors duration-80 ${
              activeNav === "new"
                ? "bg-[#FF5500] text-[#191A18]"
                : "bg-[#FF5500] text-[#191A18] hover:bg-[#ff6a1f]"
            }`}
          >
            + NEW CHALLENGE
          </Link>
          <span className="hidden px-2 font-mono text-[11px] text-[#91918E] sm:inline">
            {email}
          </span>
          <form action={handleSignOut}>
            <button
              type="submit"
              className="rounded border border-[#2E302C] bg-[#222420] px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#91918E] uppercase transition-colors duration-80 hover:border-[#FF3B30] hover:text-[#FF3B30]"
            >
              SIGN OUT
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
