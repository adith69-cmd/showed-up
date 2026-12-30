import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { useSheetHost } from '../hooks/useSheetHost';
import { useShellLayout } from '../hooks/useShellLayout';

export type ToastData = {
  id: number;
  title: string;
  body?: string;
};

type ToastProps = {
  toast: ToastData | null;
  onDismiss: () => void;
};

/** Floating confirmation toast; portals into the active shell (viewport or phone canvas). */
export function Toast({ toast, onDismiss }: ToastProps) {
  const host = useSheetHost();
  const isExpanded = useShellLayout() === 'expanded';
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => dismissRef.current(), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast || !host?.current) return null;

  return createPortal(
    <div
      className={[
        'pointer-events-none absolute inset-x-0 z-[60] flex justify-center px-4',
        isExpanded ? 'bottom-7' : 'bottom-[calc(104px+env(safe-area-inset-bottom))]',
      ].join(' ')}
    >
      <div
        role="status"
        aria-live="polite"
        className="animate-toast-in flex max-w-[420px] items-start gap-3 rounded-[16px] border border-lime/30 bg-[#101A10]/95 px-4 py-3 shadow-phone backdrop-blur"
      >
        <span
          aria-hidden="true"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-lime text-ink"
        >
          <Check size={16} strokeWidth={3.2} />
        </span>
        <div className="min-w-0">
          <p className="text-body font-bold text-cream">{toast.title}</p>
          {toast.body && <p className="mt-0.5 text-caption text-muted">{toast.body}</p>}
        </div>
      </div>
    </div>,
    host.current,
  );
}
