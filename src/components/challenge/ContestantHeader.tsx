"use client";

import Link from "next/link";
import { useEffect } from "react";
import { saveRecentChallenge } from "@/lib/recent-challenges";

interface ContestantHeaderProps {
  token: string;
  title: string;
  displayName: string;
  format: string;
  activeTab: "overview" | "results" | "leaderboard";
}

export function ContestantHeader({
  token,
  title,
  displayName,
  format,
  activeTab,
}: ContestantHeaderProps) {
  useEffect(() => {
    saveRecentChallenge({ token, title, displayName, format });
  }, [token, title, displayName, format]);

  const tabs = [
    { id: "overview" as const, label: "OVERVIEW", href: `/c/${token}` },
    { id: "results" as const, label: "RESULTS", href: `/c/${token}/results` },
    {
      id: "leaderboard" as const,
      label: "LEADERBOARD",
      href: `/c/${token}/leaderboard`,
    },
  ];

  return (
    <header className="border-b border-[#2E302C] bg-[#1E201D]">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#464744] bg-[#222420] font-mono text-sm font-bold text-[#FF5500]">
              K
            </span>
            <span className="font-display text-lg tracking-wider text-[#F2F1ED]">
              KEYCLASH
            </span>
          </Link>
          <span className="text-[#464744]">/</span>
          <span className="truncate font-mono text-xs text-[#91918E]">{title}</span>
        </div>

        <nav className="flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <Link
                key={tab.id}
                href={tab.href}
                className={`rounded border px-3 py-1.5 transition-colors duration-80 ${
                  isActive
                    ? "border-[#FF5500] bg-[#FF5500] text-[#191A18]"
                    : "border-[#2E302C] bg-[#222420] text-[#91918E] hover:text-[#F2F1ED]"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
