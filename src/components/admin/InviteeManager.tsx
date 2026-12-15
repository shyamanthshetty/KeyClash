"use client";

import { useActionState, useState, useTransition } from "react";
import {
  addInviteesAction,
  resetInviteeAttemptsAction,
  type AddInviteesState,
} from "@/app/admin/challenges/[id]/actions";

export interface InviteeRow {
  id: string;
  token: string;
  displayName: string;
  nameLocked: boolean;
  attemptsUsed: number;
  bestWpm: number | null;
}

interface InviteeManagerProps {
  challengeId: string;
  maxAttempts: number;
  invitees: InviteeRow[];
}

const initialState: AddInviteesState = {};

export function InviteeManager({
  challengeId,
  maxAttempts,
  invitees,
}: InviteeManagerProps) {
  const boundAction = addInviteesAction.bind(null, challengeId);
  const [state, formAction, pending] = useActionState(boundAction, initialState);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [namesInput, setNamesInput] = useState("");
  const [resetting, startReset] = useTransition();

  async function handleCopyLink(invitee: InviteeRow) {
    const url = `${window.location.origin}/c/${invitee.token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(invitee.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === invitee.id ? null : current));
      }, 2000);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <form
        action={async (formData) => {
          await formAction(formData);
          setNamesInput("");
        }}
        className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6"
      >
        <div>
          <h2 className="text-base font-semibold text-white">Add Invitees</h2>
          <p className="text-xs text-zinc-400">
            Enter one name per line (or comma-separated) to generate shareable links.
          </p>
        </div>

        {state.error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2 text-xs text-red-300">
            {state.error}
          </div>
        )}
        {state.addedCount && !state.error && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
            Added {state.addedCount} invitee{state.addedCount > 1 ? "s" : ""}.
          </div>
        )}

        <textarea
          name="names"
          rows={3}
          required
          value={namesInput}
          onChange={(e) => setNamesInput(e.target.value)}
          placeholder={"Alice Johnson\nBob Smith"}
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-amber-400"
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:opacity-60"
          >
            {pending ? "Generating links..." : "Add Invitees"}
          </button>
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
        <div className="border-b border-zinc-800 px-6 py-4">
          <h2 className="text-base font-semibold text-white">
            Invitees ({invitees.length})
          </h2>
        </div>

        {invitees.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-zinc-400">
            No invitees yet. Add participants above to generate their unique links.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-900 text-xs uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-6 py-3 font-medium">Display Name</th>
                  <th className="px-6 py-3 font-medium">Attempts</th>
                  <th className="px-6 py-3 font-medium">Best WPM</th>
                  <th className="px-6 py-3 font-medium">Shareable Link</th>
                  <th className="px-6 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {invitees.map((inv) => (
                  <tr key={inv.id} className="hover:bg-zinc-800/30">
                    <td className="px-6 py-3.5 font-medium text-white">
                      {inv.displayName}
                      {inv.nameLocked && (
                        <span className="ml-2 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                          locked
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-zinc-300">
                      {inv.attemptsUsed} / {maxAttempts}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-amber-400">
                      {inv.bestWpm !== null ? inv.bestWpm : "—"}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-zinc-400">
                      /c/{inv.token}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyLink(inv)}
                          className="rounded-md border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
                        >
                          {copiedId === inv.id ? "Copied!" : "Copy Link"}
                        </button>
                        {inv.attemptsUsed > 0 && (
                          <button
                            type="button"
                            disabled={resetting}
                            onClick={() =>
                              startReset(async () => {
                                await resetInviteeAttemptsAction(challengeId, inv.id);
                              })
                            }
                            className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 disabled:opacity-60"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
