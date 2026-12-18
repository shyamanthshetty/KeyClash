import Link from "next/link";
import { signOut } from "@/auth";
import { KeyClashLogoMark } from "@/components/ui/KeyClashLogoMark";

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
    <header className="border-b border-[#2E302C] bg-[#191A18]">
      <div className="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-2 sm:px-8">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="flex items-center gap-2.5">
            <KeyClashLogoMark />
            <span className="font-headline text-[22px] tracking-wide text-[#F2F1ED] uppercase">
              KEYCLASH
            </span>
          </Link>
          <span className="hidden h-4 w-px bg-[#2E302C] sm:inline-block" />
          <span className="hidden font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase sm:inline">
            ADMIN CONSOLE
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin"
            className={`rounded border px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors duration-80 ${
              activeNav === "challenges"
                ? "border-[#464744] bg-[#222420] text-[#F2F1ED]"
                : "border-[#2E302C] bg-[#191A18] text-[#91918E] hover:border-[#464744] hover:text-[#F2F1ED]"
            }`}
          >
            CHALLENGES
          </Link>
          <Link
            href="/admin/challenges/new"
            className="rounded border border-[#FF5500] bg-[#FF5500] px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:border-[#E9E6DF] hover:bg-[#E9E6DF]"
          >
            + NEW CHALLENGE
          </Link>
          <div className="hidden items-center gap-2 rounded border border-[#2E302C] bg-[#1E201D] px-3 py-1 md:flex">
            <span className="font-mono text-[11px] text-[#F2F1ED]">{email}</span>
            <span className="rounded-xs border border-[#464744] bg-[#222420] px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#FF5500] uppercase">
              {role}
            </span>
          </div>
          <form action={handleSignOut}>
            <button
              type="submit"
              className="rounded border border-[#2E302C] bg-[#222420] px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF3B30] hover:text-[#FF3B30]"
            >
              SIGN OUT
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
