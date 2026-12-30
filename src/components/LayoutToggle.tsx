import { Maximize2, Smartphone } from 'lucide-react';
import { useAppStore } from '../store/appStore';

type LayoutToggleProps = {
  className?: string;
};

/**
 * Desktop-only switch between the default 430px phone canvas and expanded desktop.
 * The choice is persisted in the single `showedup_state_v1` store.
 */
export function LayoutToggle({ className = '' }: LayoutToggleProps) {
  const desktopExpanded = useAppStore((state) => state.desktopExpanded);
  const toggleDesktopExpanded = useAppStore((state) => state.toggleDesktopExpanded);

  return (
    <button
      type="button"
      onClick={toggleDesktopExpanded}
      aria-label={desktopExpanded ? 'Switch to phone preview' : 'Expand to desktop'}
      className={[
        'pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/10 bg-card/90 px-4 text-caption font-bold text-cream shadow-pill backdrop-blur-xl transition duration-150 hover:border-lime/40 hover:text-lime active:scale-[0.98]',
        className,
      ].join(' ')}
    >
      {desktopExpanded ? (
        <Smartphone size={16} className="text-lime" aria-hidden="true" />
      ) : (
        <Maximize2 size={16} className="text-lime" aria-hidden="true" />
      )}
      <span>{desktopExpanded ? 'Phone preview' : 'Expand to desktop'}</span>
    </button>
  );
}
