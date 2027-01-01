"use client";

import { useRef, useState, useTransition, useActionState } from "react";
import {
  addInviteesAction,
  resetInviteeAttemptsAction,
  type AddInviteesState,
} from "@/app/admin/challenges/[id]/actions";

interface TaggedUserOption {
  id: string;
  username: string | null;
  email: string;
}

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
  const [userQuery, setUserQuery] = useState("");
  const [searchResults, setSearchResults] = useState<TaggedUserOption[]>([]);
  const [taggedUsers, setTaggedUsers] = useState<TaggedUserOption[]>([]);
  const [resetting, startReset] = useTransition();
  const searchAbortRef = useRef<AbortController | null>(null);

  function handleUserQueryChange(rawValue: string) {
    setUserQuery(rawValue);
    const q = rawValue.trim();
    searchAbortRef.current?.abort();

    if (!q) {
      setSearchResults([]);
      return;
    }

    const controller = new AbortController();
    searchAbortRef.current = controller;

    fetch(`/api/admin/users/search?q=${encodeURIComponent(q)}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : { users: [] }))
      .then((data: { users?: TaggedUserOption[] }) => {
        if (!controller.signal.aborted) {
          setSearchResults(data.users ?? []);
        }
      })
      .catch(() => {
        // Ignore aborted requests
      });
  }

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
          setTaggedUsers([]);
          setUserQuery("");
          setSearchResults([]);
        }}
        className="flex flex-col gap-4 rounded border border-[#2E302C] bg-[#1E201D] p-6"
      >
        <div>
          <h2 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
            ADD INVITEES
          </h2>
          <p className="mt-1 text-xs text-[#91918E]">
            Tag registered contestants by @username/email or enter guest names below.
          </p>
        </div>

        {state.error && (
          <div className="rounded border border-[#FF3B30]/50 bg-[#FF3B30]/10 px-3.5 py-2 font-mono text-xs text-[#FF3B30]">
            {state.error}
          </div>
        )}
        {state.addedCount && !state.error && (
          <div className="rounded border border-[#2EE59D]/40 bg-[#2EE59D]/10 px-3.5 py-2 font-mono text-xs text-[#2EE59D]">
            ADDED {state.addedCount} INVITEE{state.addedCount > 1 ? "S" : ""}.
          </div>
        )}

        <input
          type="hidden"
          name="taggedUserIds"
          value={taggedUsers.map((u) => u.id).join(",")}
        />

        <div className="flex flex-col gap-2">
          <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
            TAG REGISTERED USERS
          </span>
          <input
            type="text"
            value={userQuery}
            onChange={(e) => handleUserQueryChange(e.target.value)}
            placeholder="Search by username or email..."
            className="rounded border border-[#2E302C] bg-[#191A18] px-3.5 py-2 font-mono text-xs text-[#F2F1ED] placeholder-[#91918E]/50 outline-none focus:border-[#FF5500]"
          />

          {searchResults.length > 0 && (
            <div className="flex flex-col divide-y divide-[#2E302C] rounded border border-[#2E302C] bg-[#191A18]">
              {searchResults.map((u) => {
                const alreadyAdded = taggedUsers.some((t) => t.id === u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => {
                      if (!alreadyAdded) {
                        setTaggedUsers((prev) => [...prev, u]);
                      }
                      setUserQuery("");
                      setSearchResults([]);
                    }}
                    className="flex items-center justify-between px-3.5 py-2 text-left font-mono text-xs text-[#F2F1ED] transition-colors duration-80 hover:bg-[#222420] disabled:opacity-40"
                  >
                    <span>
                      {u.username ? `@${u.username}` : u.email}{" "}
                      <span className="text-[#91918E]">({u.email})</span>
                    </span>
                    <span className="text-[10px] text-[#FF5500] uppercase">
                      {alreadyAdded ? "TAGGED" : "+ TAG"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {taggedUsers.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {taggedUsers.map((u) => (
                <span
                  key={u.id}
                  className="inline-flex items-center gap-2 rounded border border-[#FF5500]/40 bg-[#FF5500]/10 px-2.5 py-1 font-mono text-[11px] text-[#F2F1ED]"
                >
                  <span>{u.username ? `@${u.username}` : u.email}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setTaggedUsers((prev) => prev.filter((item) => item.id !== u.id))
                    }
                    className="text-[#91918E] hover:text-[#FF3B30]"
                    aria-label="Remove tagged user"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <textarea
          name="names"
          rows={3}
          required={taggedUsers.length === 0}
          value={namesInput}
          onChange={(e) => setNamesInput(e.target.value)}
          placeholder={"Alice Johnson\nBob Smith"}
          className="rounded border border-[#2E302C] bg-[#191A18] px-3.5 py-2.5 font-mono text-sm text-[#F2F1ED] placeholder-[#91918E]/50 outline-none focus:border-[#FF5500]"
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="rounded bg-[#FF5500] px-4 py-2 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:bg-[#ff6a1f] disabled:opacity-60"
          >
            {pending ? "GENERATING..." : "GENERATE LINKS"}
          </button>
        </div>
      </form>

      <section className="overflow-hidden border border-[#2E302C] bg-[#1E201D]">
        <div className="border-b border-[#2E302C] px-6 py-4">
          <h2 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase tabular-nums">
            INVITEES ({invitees.length})
          </h2>
        </div>

        {invitees.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-[#91918E]">
            No invitees yet. Add participants above to generate their unique links.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#2E302C] bg-[#222420] font-mono text-[11px] tracking-[0.1em] text-[#91918E] uppercase">
                <tr>
                  <th className="px-6 py-3 font-semibold">Display Name</th>
                  <th className="px-6 py-3 font-semibold">Attempts</th>
                  <th className="px-6 py-3 font-semibold">Best WPM</th>
                  <th className="px-6 py-3 font-semibold">Shareable Link</th>
                  <th className="px-6 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E302C]">
                {invitees.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#222420]">
                    <td className="px-6 py-3.5 font-medium text-[#F2F1ED]">
                      {inv.displayName}
                      {inv.nameLocked && (
                        <span className="ml-2 rounded border border-[#2E302C] bg-[#222420] px-1.5 py-0.5 font-mono text-[10px] text-[#91918E] uppercase">
                          LOCKED
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[#F2F1ED] tabular-nums">
                      {inv.attemptsUsed} / {maxAttempts}
                    </td>
                    <td className="px-6 py-3.5 font-mono font-bold text-[#FF5500] tabular-nums">
                      {inv.bestWpm !== null ? inv.bestWpm : "—"}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-[#91918E]">
                      /c/{inv.token}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyLink(inv)}
                          className="rounded border border-[#2E302C] bg-[#222420] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF5500]"
                        >
                          {copiedId === inv.id ? "COPIED" : "COPY LINK"}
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
                            className="rounded border border-[#2E302C] bg-[#191A18] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#91918E] uppercase transition-colors duration-80 hover:border-[#FF5500] hover:text-[#F2F1ED] disabled:opacity-60"
                          >
                            RESET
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
