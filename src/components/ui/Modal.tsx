import { useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  subtitle?: string;
  maxWidthClass?: string;
  headerVariant?: 'navy' | 'light';
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  subtitle,
  maxWidthClass = 'max-w-xl',
  headerVariant = 'navy',
  children,
}: ModalProps) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0A1931]/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? descId : undefined}
        className={`bms-dialog-in my-auto w-full ${maxWidthClass} overflow-hidden rounded-2xl border border-[#E4DFD3] bg-white shadow-2xl`}
      >
        <div
          className={`flex items-start justify-between gap-4 px-6 py-4 ${
            headerVariant === 'navy'
              ? 'bms-navy-panel text-white'
              : 'border-b border-[#E4DFD3] bg-[#FAF9F5] text-[#0A1931]'
          }`}
        >
          <div className="min-w-0">
            {eyebrow && (
              <div
                className={`text-xs font-semibold tracking-wide ${
                  headerVariant === 'navy' ? 'text-[#E4B64C]' : 'text-[#85580A]'
                }`}
              >
                {eyebrow}
              </div>
            )}
            <h3
              id={titleId}
              className={`font-editorial text-lg font-semibold leading-snug ${
                headerVariant === 'navy' ? 'text-white' : 'text-[#0A1931]'
              }`}
            >
              {title}
            </h3>
            {subtitle && (
              <p
                id={descId}
                className={`mt-0.5 text-xs ${
                  headerVariant === 'navy' ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
              headerVariant === 'navy'
                ? 'text-slate-200 hover:bg-white/15 hover:text-white'
                : 'text-slate-600 hover:bg-[#EFECE3] hover:text-[#0A1931]'
            }`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[82vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
