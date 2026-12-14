import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import heroCampusImg from '../../assets/images/bmsce_official_building1.png';

interface PageBannerProps {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  variant?: 'navy' | 'paper';
  showCampusBackdrop?: boolean;
}

export function PageBanner({
  eyebrow,
  title,
  description,
  actions,
  variant = 'navy',
  showCampusBackdrop = false,
}: PageBannerProps) {
  if (variant === 'paper') {
    return (
      <section className="bms-card rounded-2xl p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <div className="text-xs font-semibold tracking-wide text-[#85580A]">{eyebrow}</div>
            <h1 className="mt-1 font-editorial text-2xl font-semibold text-[#0A1931] sm:text-3xl">
              {title}
            </h1>
            {description && (
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-2xl bg-[#0A1931] p-6 text-white shadow-md sm:p-8">
      {showCampusBackdrop && (
        <>
          <img
            src={heroCampusImg}
            alt="BMSCE Heritage Campus"
            className="absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A1931] via-[#0F274A]/95 to-[#0F274A]/75" />
        </>
      )}
      <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="min-w-0 max-w-2xl">
          <div className="text-xs font-semibold tracking-wide text-[#E4B64C]">{eyebrow}</div>
          <h1 className="mt-1.5 font-editorial text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {title}
          </h1>
          {description && (
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{description}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </section>
  );
}

export interface SegmentedTabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
  icon?: ReactNode;
}

interface SegmentedTabsProps<T extends string> {
  items: SegmentedTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
}: SegmentedTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-[#E4DFD3] bg-white p-1 shadow-2xs"
    >
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.id)}
            className={`inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              selected
                ? 'bg-[#0F274A] text-white shadow-2xs'
                : 'text-slate-700 hover:bg-[#FAF9F5] hover:text-[#0A1931]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  selected ? 'text-[#E4B64C]' : 'text-slate-600'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface FeedbackBannerProps {
  tone: 'error' | 'success' | 'info';
  message: string;
}

export function FeedbackBanner({ tone, message }: FeedbackBannerProps) {
  const styles =
    tone === 'error'
      ? 'border-red-300 bg-red-50 text-red-900'
      : tone === 'success'
        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
        : 'border-[#D5C397] bg-[#FCF6E8] text-[#0A1931]';

  const Icon = tone === 'error' ? AlertCircle : tone === 'success' ? CheckCircle2 : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium leading-relaxed ${styles}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
