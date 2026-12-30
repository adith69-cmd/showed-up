import { Check } from 'lucide-react';

type BrandMarkProps = {
  compact?: boolean;
  subtitle?: boolean;
  className?: string;
};

export function BrandMark({ compact = false, subtitle = false, className = '' }: BrandMarkProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <span
        aria-hidden="true"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-lime text-ink shadow-btn-lime"
      >
        <Check size={22} strokeWidth={3.4} />
      </span>
      {!compact && (
        <span className="min-w-0">
          <span className="block whitespace-nowrap text-[17px] font-extrabold leading-tight tracking-[-0.02em] text-cream">
            Showed Up
          </span>
          {subtitle && (
            <span className="mt-0.5 block text-caption-sm font-medium leading-snug text-muted">
              Every rep moves you forward.
            </span>
          )}
        </span>
      )}
    </div>
  );
}
