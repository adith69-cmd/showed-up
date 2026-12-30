export type ShellLayout = 'mobile' | 'phone' | 'expanded';

/** Viewports narrower than this always get the full-bleed mobile layout. */
export const DESKTOP_QUERY = '(min-width: 1024px)';

/**
 * Mobile (<1024px) always wins, regardless of the saved desktop preference.
 * Desktop (≥1024px) defaults to the 430px phone canvas until expanded.
 */
export function resolveShellLayout(isDesktop: boolean, desktopExpanded: boolean): ShellLayout {
  if (!isDesktop) return 'mobile';
  return desktopExpanded ? 'expanded' : 'phone';
}
