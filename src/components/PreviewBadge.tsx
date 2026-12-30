import { Sparkles } from 'lucide-react';

type PreviewBadgeProps = {
  label?: string;
  className?: string;
};

export function PreviewBadge({ label = 'Preview', className = '' }: PreviewBadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-lime/25 bg-lime/[0.08] px-2.5 py-1.5 text-caption-sm font-bold uppercase tracking-[0.1em] text-lime',
        className,
      ].join(' ')}
    >
      <Sparkles size={12} aria-hidden="true" />
      {label}
    </span>
  );
}
