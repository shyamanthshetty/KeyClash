"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { TypingTest } from "@/components/typing/TypingTest";
import type { KeystrokeEvent } from "@/lib/db/schema";

interface InviteeTestClientProps {
  token: string;
  attemptId: string;
  seed: string;
  mode: "time" | "words";
  amount: number;
}

export function InviteeTestClient({
  token,
  attemptId,
  seed,
  mode,
  amount,
}: InviteeTestClientProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleComplete = useCallback(
    async (keystrokes: KeystrokeEvent[]) => {
      setSubmitting(true);
      setError(null);

      try {
        const res = await fetch("/api/attempts/finish", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            attemptId,
            keystrokes,
          }),
        });

        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          setError(data.error ?? "Failed to save attempt.");
          setSubmitting(false);
          return;
        }

        router.push(`/c/${token}/results?attemptId=${encodeURIComponent(attemptId)}`);
        router.refresh();
      } catch {
        setError("Network error while saving your result.");
        setSubmitting(false);
      }
    },
    [token, attemptId, router]
  );

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {submitting && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          Saving and verifying your run...
        </div>
      )}

      <TypingTest
        seed={seed}
        mode={mode}
        amount={amount}
        allowRestart={false}
        disabled={submitting}
        onComplete={handleComplete}
      />
    </div>
  );
}
