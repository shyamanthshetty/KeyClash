import Link from "next/link";
import { connection } from "next/server";
import { auth, signOut } from "@/auth";

export async function HeaderAuthNav({
  showPractice = true,
  showHome = false,
}: {
  showPractice?: boolean;
  showHome?: boolean;
}) {
  await connection();
  const session = await auth();
  const isAdmin =
    session?.user?.role === "admin" || session?.user?.role === "superadmin";

  return (
    <nav className="flex flex-wrap items-center gap-4 sm:gap-5 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase">
      {showHome && (
        <Link
          href="/"
          className="text-[#91918E] transition-colors duration-80 hover:text-[#F2F1ED]"
        >
          HOME
        </Link>
      )}
      {showPractice && (
        <Link
          href="/practice"
          className="text-[#91918E] transition-colors duration-80 hover:text-[#F2F1ED]"
        >
          PRACTICE
        </Link>
      )}

      {session?.user?.id ? (
        <>
          <Link
            href="/dashboard"
            className="text-[#F2F1ED] transition-colors duration-80 hover:text-[#FF5500]"
          >
            {session.user.username ? `@${session.user.username}` : "DASHBOARD"}
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              prefetch={false}
              className="rounded border border-[#2E302C] bg-[#222420] px-3 py-1.5 text-[#FF5500] transition-colors duration-80 hover:border-[#FF5500]"
            >
              ADMIN
            </Link>
          )}
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button
              type="submit"
              className="text-[#91918E] transition-colors duration-80 hover:text-[#FF3B30]"
            >
              SIGN OUT
            </button>
          </form>
        </>
      ) : (
        <>
          <Link
            href="/login"
            className="text-[#91918E] transition-colors duration-80 hover:text-[#F2F1ED]"
          >
            SIGN IN
          </Link>
          <Link
            href="/signup"
            className="rounded border border-[#FF5500] bg-[#FF5500] px-3.5 py-1.5 font-bold text-[#191A18] transition-colors duration-80 hover:bg-[#FF5500]/90"
          >
            SIGN UP
          </Link>
        </>
      )}
    </nav>
  );
}
