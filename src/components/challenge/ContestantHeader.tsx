"use client";

import Link from "next/link";
import { useEffect } from "react";
import { KeyClashLogoMark } from "@/components/ui/KeyClashLogoMark";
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
    { id: "overview" as const, label: "BRIEFING", href: `/c/${token}` },
    { id: "leaderboard" as const, label: "LEADERBOARD", href: `/c/${token}/leaderboard` },
    { id: "results" as const, label: "RESULTS", href: `/c/${token}/results` },
  ];

  return (
    <header className="border-b border-[#2E302C] bg-[#191A18]">
      <div className="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-2 sm:px-8">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <KeyClashLogoMark />
            <span className="font-headline text-[22px] tracking-wide text-[#F2F1ED] uppercase">
              KEYCLASH
            </span>
          </Link>
          <span className="hidden h-4 w-px bg-[#2E302C] sm:inline-block" />
          <span className="hidden truncate font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase sm:inline">
            {title}
          </span>
        </div>

        <nav className="flex items-center gap-1 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <Link
                key={tab.id}
                href={tab.href}
                className={`rounded border px-3.5 py-1.5 transition-colors duration-80 ${
                  isActive
                    ? "border-[#464744] bg-[#222420] text-[#F2F1ED]"
                    : "border-[#2E302C] bg-[#191A18] text-[#91918E] hover:border-[#464744] hover:text-[#F2F1ED]"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 rounded border border-[#2E302C] bg-[#1E201D] px-3 py-1.5 md:flex">
          <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
            HANDLE
          </span>
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#F2F1ED] uppercase">
            {displayName}
          </span>
        </div>
      </div>
    </header>
  );
}
