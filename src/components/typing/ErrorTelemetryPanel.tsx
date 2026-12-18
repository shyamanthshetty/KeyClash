"use client";

import { memo } from "react";

export interface TelemetrySample {
  tSec: number;
  accuracy: number;
}

export interface MistakeMarker {
  tSec: number;
  expectedChar: string;
}

interface ErrorTelemetryPanelProps {
  samples: TelemetrySample[];
  mistakes: MistakeMarker[];
  keyErrorCounts: Record<string, number>;
  elapsedSec: number;
}

export const ErrorTelemetryPanel = memo(function ErrorTelemetryPanel({
  samples,
  mistakes,
  keyErrorCounts,
  elapsedSec,
}: ErrorTelemetryPanelProps) {
  const maxTimeSec = Math.max(10, Math.ceil(elapsedSec), ...samples.map((s) => s.tSec));
  const minAcc = Math.min(
    90,
    ...samples.map((s) => Math.floor(s.accuracy / 2) * 2)
  );
  const accRange = Math.max(4, 100 - minAcc);

  const chartLeft = 44;
  const chartRight = 624;
  const chartTop = 24;
  const chartBottom = 144;
  const chartW = chartRight - chartLeft;
  const chartH = chartBottom - chartTop;

  const toX = (tSec: number) =>
    chartLeft + (Math.min(tSec, maxTimeSec) / maxTimeSec) * chartW;
  const toY = (acc: number) =>
    chartTop + ((100 - Math.max(minAcc, Math.min(100, acc))) / accRange) * chartH;

  const polylinePoints =
    samples.length > 0
      ? samples.map((s) => `${toX(s.tSec).toFixed(1)},${toY(s.accuracy).toFixed(1)}`).join(" ")
      : `${chartLeft},${chartTop} ${toX(elapsedSec).toFixed(1)},${chartTop}`;

  const playheadX = toX(elapsedSec);

  const topErrors = Object.entries(keyErrorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxErrorCount = topErrors[0]?.[1] ?? 1;

  const yLabels = [
    100,
    Math.round(100 - accRange * 0.33),
    Math.round(100 - accRange * 0.66),
    minAcc,
  ];

  return (
    <section
      aria-label="Error Telemetry and Timeline Graph"
      className="flex flex-col gap-4 rounded border border-[#2E302C] bg-[#1E201D] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E302C] pb-2.5">
        <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
          RUN TELEMETRY {"//"} MISTAKE TIMELINE &amp; KEY ERROR FREQUENCY
        </span>
        <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#91918E] uppercase">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2EE59D]" />
            ACCURACY %
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF3B30]" />
            MISTAKE EVENT
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5500]" />
            LIVE CURSOR ({Math.floor(elapsedSec)}S)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Left: Timeline SVG */}
        <div className="flex flex-col justify-between gap-2 rounded border border-[#2E302C] bg-[#191A18] p-4 lg:col-span-8">
          <div className="flex items-center justify-between font-mono text-[11px] font-semibold tracking-[0.08em] uppercase tabular-nums">
            <span className="text-[#F2F1ED]">
              TIMELINE {"//"} ACCURACY &amp; MISTAKE LOG (00S –{" "}
              {String(Math.floor(elapsedSec)).padStart(2, "0")}S)
            </span>
            <span className="text-[#91918E]">
              {mistakes.length} ERROR{mistakes.length === 1 ? "" : "S"} LOGGED
            </span>
          </div>

          <svg viewBox="0 0 640 168" className="block h-40 w-full">
            {[0, 1, 2, 3].map((step) => {
              const y = chartTop + (step / 3) * chartH;
              return (
                <g key={step}>
                  <line
                    x1={chartLeft}
                    y1={y}
                    x2={chartRight}
                    y2={y}
                    stroke="#2E302C"
                    strokeWidth="1"
                  />
                  <text
                    x={36}
                    y={y + 4}
                    textAnchor="end"
                    fill="#91918E"
                    fontSize="10"
                    fontFamily="var(--font-spline-mono), monospace"
                  >
                    {yLabels[step]}%
                  </text>
                </g>
              );
            })}

            {mistakes.map((m, idx) => {
              const mx = toX(m.tSec);
              return (
                <g key={`${m.tSec}-${idx}`}>
                  <line
                    x1={mx}
                    y1={chartTop}
                    x2={mx}
                    y2={chartBottom}
                    stroke="#FF3B30"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <circle cx={mx} cy={chartBottom - 4} r="3" fill="#FF3B30" />
                </g>
              );
            })}

            <polyline
              fill="none"
              stroke="#2EE59D"
              strokeWidth="2"
              points={polylinePoints}
            />

            <line
              x1={playheadX}
              y1={chartTop - 4}
              x2={playheadX}
              y2={chartBottom + 4}
              stroke="#FF5500"
              strokeWidth="1.5"
            />
            <rect
              x={Math.max(chartLeft, Math.min(chartRight - 26, playheadX - 13))}
              y={6}
              width="26"
              height="14"
              rx="2"
              fill="#FF5500"
            />
            <text
              x={Math.max(chartLeft + 13, Math.min(chartRight - 13, playheadX))}
              y={16}
              textAnchor="middle"
              fill="#191A18"
              fontSize="9"
              fontWeight="700"
              fontFamily="var(--font-spline-mono), monospace"
            >
              {Math.floor(elapsedSec)}S
            </text>
          </svg>
        </div>

        {/* Right: Key Error Frequency */}
        <div className="flex flex-col justify-between gap-3 rounded border border-[#2E302C] bg-[#191A18] p-4 lg:col-span-4">
          <div className="flex items-center justify-between font-mono text-[11px] font-semibold tracking-[0.08em] uppercase">
            <span className="text-[#F2F1ED]">KEY ERROR FREQUENCY</span>
            <span className="text-[#91918E]">TOP 5</span>
          </div>

          {topErrors.length === 0 ? (
            <div className="flex flex-1 items-center justify-center font-mono text-xs text-[#2EE59D] uppercase">
              100% CLEAN — NO ERRORS
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-center gap-2.5">
              {topErrors.map(([char, count]) => {
                const pct = Math.max(12, Math.round((count / maxErrorCount) * 100));
                const displayChar = char === " " ? "SPC" : char.toUpperCase();
                return (
                  <div key={char} className="flex items-center gap-3 font-mono text-xs">
                    <span className="inline-flex h-6 w-8 items-center justify-center rounded border border-[#2E302C] bg-[#222420] font-semibold text-[#F2F1ED]">
                      {displayChar}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-xs bg-[#222420]">
                      <div
                        className="h-full bg-[#FF3B30]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-[#FF3B30] tabular-nums">
                      {count}x
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
});
