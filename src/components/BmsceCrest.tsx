import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import officialSealUrl from '../assets/images/bmsce_official_seal.svg';

export function BmsceCrest({
  size = 40,
  variant = 'navy',
}: {
  size?: number;
  variant?: 'navy' | 'gold-on-dark';
}) {
  const ringClass =
    variant === 'gold-on-dark'
      ? 'ring-2 ring-[#E4B64C]/85 bg-white shadow-sm'
      : 'ring-2 ring-[#85580A]/60 bg-white shadow-2xs';

  return (
    <span
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full p-0.5 ${ringClass}`}
    >
      <img
        src={officialSealUrl}
        alt="B.M.S. College of Engineering Official Seal"
        className="h-full w-full object-contain"
      />
    </span>
  );
}

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  const latest = toasts[toasts.length - 1];

  return (
    <div
      className="fixed bottom-4 right-4 z-50 max-w-sm"
      role="status"
      aria-live="polite"
    >
      <div
        className={`bms-fade-in flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-xl ${
          latest.tone === 'success'
            ? 'border-emerald-300 bg-white text-[#0A1931]'
            : latest.tone === 'error'
              ? 'border-red-300 bg-white text-red-900'
              : 'border-white/15 bg-[#0A1931] text-white'
        }`}
      >
        {latest.tone === 'success' ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        ) : latest.tone === 'error' ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
        ) : (
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E4B64C]" />
        )}
        <span className="leading-snug font-medium">{latest.text}</span>
        <button
          type="button"
          onClick={() => onDismiss(latest.id)}
          className="ml-auto inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md opacity-75 hover:opacity-100"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

interface BoundaryProps {
  children: React.ReactNode;
}

interface BoundaryState {
  hasError: boolean;
  message: string;
}

export class CampusErrorBoundary extends React.Component<BoundaryProps, BoundaryState> {
  constructor(props: BoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred in the BMSCE portal.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0] p-6">
          <div className="bms-card max-w-lg rounded-2xl p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="font-editorial text-2xl font-semibold text-[#0A1931]">
              Unable to load BMSCE workspace
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              A permissions or runtime issue interrupted this view. Please reload or sign in again.
            </p>
            <p className="mt-3 rounded-lg bg-[#F7F5F0] px-3 py-2 font-mono text-xs text-slate-700 break-words">
              {this.state.message.slice(0, 220)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bms-btn-primary mt-5"
            >
              Reload BMSCE Portal
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
