import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useSheetHost } from '../hooks/useSheetHost';

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function BottomSheet({ open, onClose, title, subtitle, children }: BottomSheetProps) {
  const host = useSheetHost();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const descId = useId();

  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const getFocusable = () =>
      panel
        ? [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
            (element) => element.offsetParent !== null,
          )
        : [];

    panel?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;

      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || active === panel || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open || !host?.current) return null;

  return createPortal(
    <div className="absolute inset-0">
      <button
        type="button"
        aria-label="Close sheet"
        tabIndex={-1}
        onClick={() => onCloseRef.current()}
        className="animate-fade-in pointer-events-auto absolute inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-[2px]"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3"
        style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={subtitle ? descId : undefined}
          tabIndex={-1}
          className="animate-sheet-up pointer-events-auto relative max-h-[calc(100dvh-24px)] w-full max-w-[520px] overflow-y-auto overscroll-contain rounded-[26px] border border-line bg-card-gradient p-5 shadow-phone outline-none"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-heading text-cream">
                {title}
              </h2>
              {subtitle && (
                <p id={descId} className="mt-1.5 text-body text-muted">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onCloseRef.current()}
              aria-label="Close"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-white/[0.04] text-muted transition hover:border-white/20 hover:text-cream"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-4">{children}</div>
        </div>
      </div>
    </div>,
    host.current,
  );
}
