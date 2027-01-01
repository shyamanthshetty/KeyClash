import Link from "next/link";
import { Suspense } from "react";
import { PracticeClient } from "@/components/practice/PracticeClient";
import { HeaderAuthNav } from "@/components/ui/HeaderAuthNav";
import { KeyClashLogoMark } from "@/components/ui/KeyClashLogoMark";

export default function PracticePage() {
  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <header className="border-b border-[#2E302C] bg-[#191A18]">
        <div className="mx-auto flex min-h-16 w-full max-w-[1400px] items-center justify-between px-6 sm:px-10">
          <Link href="/" className="flex items-center gap-2.5">
            <KeyClashLogoMark />
            <span className="font-headline text-[22px] tracking-wide text-[#F2F1ED] uppercase">
              KEYCLASH
            </span>
          </Link>

          <Suspense
            fallback={
              <div className="h-7 w-40 rounded border border-[#2E302C] bg-[#1E201D]" />
            }
          >
            <HeaderAuthNav showHome showPractice={false} />
          </Suspense>
        </div>
      </header>

      <PracticeClient />
    </div>
  );
}
