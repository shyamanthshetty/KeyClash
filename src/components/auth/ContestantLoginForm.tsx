"use client";

import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";

export function ContestantLoginForm({
  googleEnabled,
}: {
  googleEnabled: boolean;
}) {
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get("callbackUrl") || "";
  const callbackUrl = rawCallback.startsWith("/") ? rawCallback : "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("INVALID EMAIL OR PASSWORD.");
        setPending(false);
        return;
      }

      if (callbackUrl) {
        window.location.assign(callbackUrl);
        return;
      }

      const sessionRes = await fetch("/api/auth/session");
      const sessionData = (await sessionRes.json()) as {
        user?: { role?: string };
      } | null;
      const role = sessionData?.user?.role;
      const target =
        role === "admin" || role === "superadmin" ? "/admin" : "/dashboard";
      window.location.assign(target);
    } catch {
      setError("UNABLE TO SIGN IN RIGHT NOW.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div className="rounded border border-[#FF3B30]/50 bg-[#FF3B30]/10 px-3.5 py-2.5 font-mono text-xs text-[#FF3B30]">
          {error}
        </div>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
          EMAIL
        </span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="rounded border border-[#2E302C] bg-[#191A18] px-3.5 py-2.5 font-mono text-sm text-[#F2F1ED] placeholder-[#91918E]/50 outline-none transition-colors duration-80 focus:border-[#FF5500]"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
          PASSWORD
        </span>
        <div className="relative flex items-center">
          <input
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded border border-[#2E302C] bg-[#191A18] py-2.5 pr-16 pl-3.5 font-mono text-sm text-[#F2F1ED] placeholder-[#91918E]/50 outline-none transition-colors duration-80 focus:border-[#FF5500]"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute right-2 rounded px-2 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#91918E] uppercase transition-colors duration-80 hover:text-[#F2F1ED]"
          >
            {showPassword ? "HIDE" : "SHOW"}
          </button>
        </div>
      </label>

      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded border border-[#FF5500] bg-[#FF5500] px-5 py-3 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:bg-[#FF5500]/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "AUTHENTICATING..." : "SIGN IN"}
      </button>

      {googleEnabled && (
        <>
          <div className="my-1 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#2E302C]" />
            <span className="font-mono text-[10px] tracking-[0.1em] text-[#91918E] uppercase">
              OR
            </span>
            <div className="h-px flex-1 bg-[#2E302C]" />
          </div>
          <button
            type="button"
            onClick={() =>
              signIn("google", { callbackUrl: callbackUrl || "/dashboard" })
            }
            className="rounded border border-[#2E302C] bg-[#222420] px-5 py-2.5 font-mono text-xs font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF5500]"
          >
            CONTINUE WITH GOOGLE
          </button>
        </>
      )}
    </form>
  );
}
