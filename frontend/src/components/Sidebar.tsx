import { Flame } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useBotMood } from '../hooks/useBotMood';
import { BOT_LABELS } from '../lib/botMoods';
import { navItems } from '../lib/navigation';
import { BrandMark } from './BrandMark';
import { PixelBot } from './PixelBot';

export function Sidebar() {
  const { mood } = useBotMood();

  return (
    <aside className="sticky top-0 flex h-dvh w-[240px] shrink-0 flex-col overflow-hidden border-r border-line bg-app px-5 pb-5 pt-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-52 bg-top-glow opacity-80"
      />

      <div className="relative z-10 flex h-full flex-col">
        <BrandMark subtitle />

        <div
          className="mt-5 flex items-center gap-2.5 rounded-[16px] border border-line bg-card-gradient px-3 py-2.5 shadow-card"
          data-sidebar-bot
        >
          <PixelBot mood={mood} size="sm" />
          <div className="min-w-0">
            <p className="text-caption-sm font-semibold leading-snug text-muted">Pixel Bot</p>
            <p
              data-bot-label
              className="truncate text-caption-sm font-bold uppercase leading-snug tracking-[0.08em] text-lime"
            >
              {BOT_LABELS[mood]}
            </p>
          </div>
        </div>

        <p className="eyebrow mb-3 mt-6 px-2">Navigate</p>
        <nav aria-label="Primary" className="flex flex-col gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    'flex min-h-[48px] items-center gap-3 rounded-[14px] px-3.5 text-body font-semibold transition-colors duration-150',
                    isActive
                      ? 'bg-lime text-ink shadow-btn-lime'
                      : 'text-muted hover:bg-white/[0.05] hover:text-cream',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={19} strokeWidth={isActive ? 2.4 : 2} aria-hidden="true" />
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="ml-auto h-1.5 w-1.5 rounded-full bg-ink/70"
                      />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <div className="rounded-card border border-line bg-card-gradient p-4 shadow-card">
            <div className="mb-2 flex items-center gap-2 text-lime">
              <Flame size={15} aria-hidden="true" />
              <span className="text-caption-sm font-bold uppercase tracking-[0.14em]">
                Stage 7
              </span>
            </div>
            <p className="text-caption font-semibold text-cream">Training is live.</p>
            <p className="mt-1 text-caption-sm text-muted">
              Build a session, pick a template, or log sets with the new Train tab. Pixel Bot,
              grace tokens, comeback flow, Crew and reminders are all still in.
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-caption-sm text-muted">Showing up is the win.</span>
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-lime shadow-[0_0_12px_rgba(183,255,0,0.8)]"
            />
          </div>
        </div>
      </div>
    </aside>
  );
}
