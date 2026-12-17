import React from 'react';

export interface ProcessingProgressProps {
  label: string;
  progress: number; // 0 to 100
  detail?: string;
}

function getStageLabel(progress: number): string {
  if (progress < 30) return 'Reading';
  if (progress < 75) return 'Processing';
  if (progress < 100) return 'Encoding';
  return 'Done';
}

export const ProcessingProgress: React.FC<ProcessingProgressProps> = ({
  label,
  progress,
  detail,
}) => {
  const clamped = Math.min(100, Math.max(0, Math.round(progress)));
  const stage = getStageLabel(clamped);

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-scale-in relative overflow-hidden rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 via-white to-brand-50/70 p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
            <span
              className="animate-pulse-ring absolute inset-0 rounded-xl bg-brand-600/25"
              aria-hidden="true"
            />
            <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white shadow-xs">
              <svg
                className="animate-spin-slow h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="currentColor"
                  strokeOpacity="0.25"
                  strokeWidth="2.5"
                />
                <path
                  d="M21 12a9 9 0 0 0-9-9"
                  stroke="#DCFCE7"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-950 sm:text-sm">{label}</span>
              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold tracking-wide text-brand-700 uppercase">
                {stage}
              </span>
            </div>
            {detail && <p className="mt-0.5 truncate text-xs text-gray-600">{detail}</p>}
          </div>
        </div>

        <span className="font-mono text-sm font-extrabold text-brand-700 tabular-nums">
          {clamped}%
        </span>
      </div>

      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-brand-100/90 p-0.5">
        <div
          className="animate-shimmer-bar h-full rounded-full transition-all duration-200 ease-out"
          style={{ width: `${Math.max(4, clamped)}%` }}
        />
      </div>
    </div>
  );
};
