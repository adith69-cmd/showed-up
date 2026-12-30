import { NavLink } from 'react-router-dom';
import { navItems } from '../lib/navigation';

type BottomNavProps = {
  /** `fixed` sits against the viewport on mobile; `canvas` stays inside the 430px phone shell. */
  variant: 'fixed' | 'canvas';
};

export function BottomNav({ variant }: BottomNavProps) {
  const nav = (
    <nav
      aria-label="Primary"
      className="pointer-events-auto flex w-full items-center gap-1 rounded-[24px] border border-white/10 bg-[#0B100C]/85 p-1.5 shadow-nav backdrop-blur-2xl"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              [
                'flex min-h-[54px] flex-1 flex-col items-center justify-center gap-1 rounded-[18px] px-2 text-[11px] font-bold leading-none tracking-[0.01em] transition-colors duration-150',
                isActive
                  ? 'bg-lime text-ink shadow-btn-lime'
                  : 'text-muted hover:bg-white/[0.05] hover:text-cream',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  if (variant === 'fixed') {
    return (
      <div
        className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4"
        style={{ bottom: 'calc(12px + env(safe-area-inset-bottom))' }}
      >
        <div className="w-full max-w-[398px]">{nav}</div>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-30 flex justify-center px-4"
      style={{ bottom: 'calc(12px + env(safe-area-inset-bottom))' }}
    >
      {nav}
    </div>
  );
}
