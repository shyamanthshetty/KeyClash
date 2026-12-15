interface LoadingPanelProps {
  label?: string;
}

export function LoadingPanel({ label = "LOADING..." }: LoadingPanelProps) {
  return (
    <div className="flex flex-1 items-center justify-center p-10">
      <div className="inline-flex items-center gap-2.5 rounded border border-[#2E302C] bg-[#1E201D] px-4 py-2.5 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
        <span className="h-2 w-2 animate-pulse rounded-full bg-[#FF5500]" />
        <span>{label}</span>
      </div>
    </div>
  );
}
