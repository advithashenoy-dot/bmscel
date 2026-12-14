import type { ReactNode } from 'react';

interface RadialGaugeProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label: string;
  sublabel?: string;
  tone?: 'navy' | 'emerald' | 'crimson' | 'bronze';
}

export function RadialGauge({
  value,
  max = 100,
  size = 64,
  strokeWidth = 6,
  label,
  sublabel,
  tone = 'navy',
}: RadialGaugeProps) {
  const clampedRatio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clampedRatio);

  const strokeColor =
    tone === 'emerald'
      ? '#047857'
      : tone === 'crimson'
        ? '#B91C1C'
        : tone === 'bronze'
          ? '#85580A'
          : '#0F274A';

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}${sublabel ? ` — ${sublabel}` : ''}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#EFECE3"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
        <span className="font-mono text-xs font-bold text-[#0A1931] tabular-nums">{label}</span>
        {sublabel && <span className="mt-0.5 text-[9px] font-medium text-slate-600">{sublabel}</span>}
      </div>
    </div>
  );
}

/** Architectural Heritage Colonnade Divider — honors BMSCE 1946 Bull Temple facade */
export function HeritageDivider({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-1" aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D5CEBE] to-[#D5CEBE]" />
      <svg width="28" height="14" viewBox="0 0 28 14" fill="none" className="shrink-0 text-[#85580A]">
        <path d="M1 12H27" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M5 12V6C5 4.2 6.5 3 8.5 3C10.5 3 12 4.2 12 6V12" stroke="currentColor" strokeWidth="1.2" />
        <path d="M16 12V6C16 4.2 17.5 3 19.5 3C21.5 3 23 4.2 23 6V12" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="14" cy="2" r="1.3" fill="currentColor" />
      </svg>
      {label && (
        <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-600">
          {label}
        </span>
      )}
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#D5CEBE] to-[#D5CEBE]" />
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading workspace">
      <div className="h-44 animate-pulse rounded-2xl border border-[#E4DFD3] bg-[#EAE6DC]" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl border border-[#E4DFD3] bg-white" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-72 animate-pulse rounded-2xl border border-[#E4DFD3] bg-white lg:col-span-7" />
        <div className="h-72 animate-pulse rounded-2xl border border-[#E4DFD3] bg-white lg:col-span-5" />
      </div>
    </div>
  );
}

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D5CEBE] bg-[#FAF9F5] px-6 py-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#E4DFD3] bg-white text-[#85580A] shadow-2xs">
        {icon}
      </div>
      <h3 className="mt-3.5 font-editorial text-lg font-semibold text-[#0A1931]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
