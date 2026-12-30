import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { useLocation } from 'react-router-dom';
import { useShellLayout, ShellLayoutContext } from '../hooks/useShellLayout';
import { SheetHostContext } from '../hooks/useSheetHost';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { DESKTOP_QUERY, resolveShellLayout } from '../lib/shellLayout';
import { useAppStore } from '../store/appStore';
import { BottomNav } from './BottomNav';
import { LayoutToggle } from './LayoutToggle';
import { Sidebar } from './Sidebar';

function TopGlow() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-top-glow"
    />
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const desktopExpanded = useAppStore((state) => state.desktopExpanded);
  const layout = resolveShellLayout(isDesktop, desktopExpanded);
  const { pathname } = useLocation();
  // Onboarding and Session are focused flows, so the bottom nav steps out of the way.
  const showNav = !pathname.startsWith('/onboarding') && !pathname.startsWith('/session');
  const phoneScrollRef = useRef<HTMLDivElement>(null);
  const sheetHostRef = useRef<HTMLDivElement>(null);

  // Each route change starts at the top — for the window (mobile/expanded)
  // and for the phone canvas's own scroll container.
  useEffect(() => {
    phoneScrollRef.current?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <SheetHostContext.Provider value={sheetHostRef}>
      <ShellLayoutContext.Provider value={layout}>
        {layout === 'expanded' ? (
          <ExpandedShell sheetHostRef={sheetHostRef}>{children}</ExpandedShell>
        ) : layout === 'phone' ? (
          <PhonePreviewShell
            showNav={showNav}
            scrollRef={phoneScrollRef}
            sheetHostRef={sheetHostRef}
          >
            {children}
          </PhonePreviewShell>
        ) : (
          <MobileShell showNav={showNav} sheetHostRef={sheetHostRef}>
            {children}
          </MobileShell>
        )}
      </ShellLayoutContext.Provider>
    </SheetHostContext.Provider>
  );
}

/** Mobile (and tablet) layout: full-bleed, safe-area padding, fixed glass nav. */
function MobileShell({
  children,
  showNav,
  sheetHostRef,
}: {
  children: ReactNode;
  showNav: boolean;
  sheetHostRef: Ref<HTMLDivElement>;
}) {
  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-app">
      <TopGlow />
      <div
        className={[
          'relative z-10 mx-auto flex min-h-dvh w-full max-w-[640px] flex-col px-5',
          showNav
            ? 'pb-[calc(112px+env(safe-area-inset-bottom))]'
            : 'pb-[calc(32px+env(safe-area-inset-bottom))]',
        ].join(' ')}
        style={{ paddingTop: 'calc(20px + env(safe-area-inset-top))' }}
      >
        {children}
      </div>
      {showNav && <BottomNav variant="fixed" />}
      <div ref={sheetHostRef} className="pointer-events-none fixed inset-0 z-50" />
    </div>
  );
}

/** Desktop default: 430px phone canvas with a floating expand pill top-right. */
function PhonePreviewShell({
  children,
  showNav,
  scrollRef,
  sheetHostRef,
}: {
  children: ReactNode;
  showNav: boolean;
  scrollRef: Ref<HTMLDivElement>;
  sheetHostRef: Ref<HTMLDivElement>;
}) {
  return (
    <div className="relative flex min-h-dvh w-full justify-center overflow-hidden bg-app">
      <LayoutToggle className="fixed right-6 top-6 z-50" />
      <div className="relative flex h-dvh min-h-dvh w-full max-w-[430px] flex-col overflow-hidden rounded-phone border border-line bg-app shadow-phone">
        <TopGlow />
        <div
          ref={scrollRef}
          className="no-scrollbar relative z-10 flex-1 overflow-y-auto overscroll-contain"
        >
          <div
            className={[
              'mx-auto flex min-h-full w-full flex-col px-5 pt-6',
              showNav ? 'pb-32' : 'pb-8',
            ].join(' ')}
          >
            {children}
          </div>
        </div>
        {showNav && <BottomNav variant="canvas" />}
        <div
          ref={sheetHostRef}
          className="pointer-events-none absolute inset-0 z-50 overflow-hidden rounded-phone"
        />
      </div>
    </div>
  );
}

/** Desktop expanded: 240px sidebar + centered ~900px content area. */
function ExpandedShell({
  children,
  sheetHostRef,
}: {
  children: ReactNode;
  sheetHostRef: Ref<HTMLDivElement>;
}) {
  return (
    <div className="relative flex min-h-dvh w-full bg-app">
      <Sidebar />
      <div className="relative min-w-0 flex-1">
        <TopGlow />
        <div className="sticky top-0 z-40 flex h-[76px] items-center justify-end px-8">
          <LayoutToggle />
        </div>
        <main className="relative z-10 mx-auto w-full max-w-[900px] px-8 pb-20 pt-2">
          {children}
        </main>
      </div>
      <div ref={sheetHostRef} className="pointer-events-none fixed inset-0 z-50" />
    </div>
  );
}

/** Re-exported here so pages can import the hook from one familiar place. */
export { useShellLayout };
