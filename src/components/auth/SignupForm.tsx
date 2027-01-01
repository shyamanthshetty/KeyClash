"use client";

import { useRef, useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { signupAction } from "@/app/signup/actions";
import {
  RESERVED_USERNAMES,
  USERNAME_REGEX,
  normalizeUsername,
} from "@/lib/validators/auth";

type AvailabilityState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "available"; message: string }
  | { status: "unavailable"; message: string };

export function SignupForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get("callbackUrl") || "/dashboard";
  const callbackUrl = rawCallback.startsWith("/") ? rawCallback : "/dashboard";

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [availability, setAvailability] = useState<AvailabilityState>({
    status: "idle",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  function handleUsernameChange(rawValue: string) {
    const nextValue = rawValue.toLowerCase();
    setUsername(nextValue);

    const normalized = normalizeUsername(nextValue);
    abortRef.current?.abort();

    if (!normalized) {
      setAvailability({ status: "idle" });
      return;
    }

    if (
      normalized.length < 3 ||
      normalized.length > 24 ||
      !USERNAME_REGEX.test(normalized)
    ) {
      setAvailability({
        status: "unavailable",
        message: "3–24 chars: lowercase letters, numbers, underscores.",
      });
      return;
    }

    if (RESERVED_USERNAMES.has(normalized)) {
      setAvailability({
        status: "unavailable",
        message: "This username is reserved.",
      });
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setAvailability({ status: "checking" });

    fetch(
      `/api/auth/check-username?username=${encodeURIComponent(normalized)}`,
      { signal: controller.signal }
    )
      .then(async (res) => {
        if (!res.ok) throw new Error("Check failed");
        return (await res.json()) as { available: boolean; message: string };
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        setAvailability(
          data.available
            ? { status: "available", message: data.message }
            : { status: "unavailable", message: data.message }
        );
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setAvailability({ status: "idle" });
      });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (availability.status === "unavailable") {
      setError(availability.message);
      return;
    }

    setPending(true);
    try {
      const result = await signupAction({
        email,
        username: normalizeUsername(username),
        password,
      });

      if (!result.ok) {
        setError(result.error ?? "Unable to create account.");
        setPending(false);
        return;
      }

      const signInResult = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (signInResult?.error) {
        router.push("/login");
        router.refresh();
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("UNABLE TO CREATE ACCOUNT RIGHT NOW.");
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
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
            USERNAME
          </span>
          {availability.status === "checking" && (
            <span className="font-mono text-[10px] tracking-[0.08em] text-[#91918E] uppercase">
              CHECKING...
            </span>
          )}
          {availability.status === "available" && (
            <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#2EE59D] uppercase">
              ✓ AVAILABLE
            </span>
          )}
          {availability.status === "unavailable" && (
            <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#FF3B30] uppercase">
              ✕ UNAVAILABLE
            </span>
          )}
        </div>
        <div className="relative flex items-center">
          <span className="pointer-events-none absolute left-3.5 font-mono text-sm text-[#91918E]">
            @
          </span>
          <input
            type="text"
            required
            autoComplete="username"
            value={username}
            onChange={(e) => handleUsernameChange(e.target.value)}
            placeholder="speed_typer"
            className={`w-full rounded border bg-[#191A18] py-2.5 pr-3.5 pl-8 font-mono text-sm text-[#F2F1ED] placeholder-[#91918E]/50 outline-none transition-colors duration-80 ${
              availability.status === "available"
                ? "border-[#2EE59D]/70 focus:border-[#2EE59D]"
                : availability.status === "unavailable"
                  ? "border-[#FF3B30]/70 focus:border-[#FF3B30]"
                  : "border-[#2E302C] focus:border-[#FF5500]"
            }`}
          />
        </div>
        {availability.status === "unavailable" && (
          <span className="font-mono text-[11px] text-[#FF3B30]">
            {availability.message}
          </span>
        )}
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
          PASSWORD
        </span>
        <div className="relative flex items-center">
          <input
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min. 8 characters"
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
        disabled={pending || availability.status === "unavailable"}
        className="mt-2 rounded border border-[#FF5500] bg-[#FF5500] px-5 py-3 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:bg-[#FF5500]/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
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
            onClick={() => signIn("google", { callbackUrl })}
            className="rounded border border-[#2E302C] bg-[#222420] px-5 py-2.5 font-mono text-xs font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF5500]"
          >
            CONTINUE WITH GOOGLE
          </button>
        </>
      )}
    </form>
  );
}
