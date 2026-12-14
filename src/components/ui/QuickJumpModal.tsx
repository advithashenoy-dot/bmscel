import { useEffect, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Modal } from './Modal';
import type { NavSection } from '../OverviewDashboard';

interface QuickJumpItem {
  id: NavSection;
  label: string;
}

interface QuickJumpModalProps {
  open: boolean;
  onClose: () => void;
  items: QuickJumpItem[];
  activeId: NavSection;
  onSelect: (id: NavSection) => void;
}

export function QuickJumpModal({
  open,
  onClose,
  items,
  activeId,
  onSelect,
}: QuickJumpModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const filtered = items.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Workspace Jump"
      eyebrow="Keyboard Navigation · Ctrl / Cmd + K"
      maxWidthClass="max-w-lg"
    >
      <div className="p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter your authorized sections..."
            aria-label="Filter workspace sections"
            className="bms-input pl-10"
          />
        </div>

        <div className="mt-4 max-h-72 divide-y divide-[#EFECE3] overflow-y-auto rounded-xl border border-[#E4DFD3]">
          {filtered.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-slate-600">
              No matching authorized section for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item) => {
              const isCurrent = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item.id);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm transition ${
                    isCurrent
                      ? 'bg-[#FCF6E8] font-semibold text-[#0A1931]'
                      : 'bg-white text-[#0A1931] hover:bg-[#FAF9F5]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#85580A]">
                    {isCurrent ? 'Current' : 'Open'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
}
