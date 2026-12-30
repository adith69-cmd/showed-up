# Showed Up

> **Every rep moves you forward.**
> The fitness app where showing up is the win — and your friends are the witnesses.

"Showed Up" is a beginner-first fitness app for people who are still becoming someone who trains. The checkmark is the product, not the workout.

---

## Status: Stage 8 complete — Vercel Services configured

Stages 0–8 are built and documented. `npm run build` passes with zero errors.

Stage 8 adds a post composer after the check-in celebration, a local Crew feed with likes, simulated crew receipts and delayed simulated likes. Existing `showedup_state_v1` data is copied forward to `showedup_state_v1b` and migrated without dropping check-ins, crew or streaks.

The repository is configured as one Vercel Services project: the Vite app serves the frontend and SPA routes, while the Node.js function handles `/api/*`. The API is publicly routed because `/api/health` is intended as a same-origin health check. There are no service bindings because neither service currently calls the other; app data remains local-first in browser storage.

What exists right now:

- **Stage 0 foundation:** Vite + React 19 + TypeScript + Tailwind CSS 3.4 frontend with the exact dark/lime design tokens (all tokens live in `frontend/tailwind.config.js`), and the responsive `Shell`:
  - **Mobile (<1024px):** full-bleed layout, top glow, safe-area padding, floating glass bottom nav.
  - **Desktop (≥1024px, default):** centered 430px phone canvas (`min-height: 100dvh`, 36px radius, subtle border, soft glow) with a floating **Expand to desktop** pill at the top-right.
  - **Desktop expanded:** 240px left sidebar (lime active nav) + centered `max-width: 900px` content area with 2-column card layouts.
  - Shell preference is persisted with the app state under `showedup_state_v1b`; saved expanded state is ignored below 1024px so mobile never breaks.
- **Onboarding (Stage 6 copy + clock picker, 4 steps):** **Set your default.** (Locked in / Low-key consistent / Slow burn / Just move) → **When do you usually move?** (analog + digital `ClockPicker`) → **What counts on a bad day?** (bare-minimum plan) → **Assemble the squad.** (name + crew name prefilled, editable) → **Let's cook.** Reopening `/onboarding` from Profile prefills the saved setup and edits it in place. Step 1 and Step 3 auto-advance; Step 2 has an explicit **Continue** and Step 4 ends with **Let's cook.**
- **Home:** identity header with `Default: <chosen option>` (mirroring the option exactly, e.g. `Default: Slow burn`), avatar button in the top-right that opens **Profile**, live streak pill, a plan-aware Today card (`TODAY, 7:00 AM`, `10 minutes is enough.` / `{N} minutes is enough.` for a custom plan, **Start**, **Tiny version**, **Not today**, **Edit** pencil that opens the session builder), checked-in state, rest-day state, crew strip, evidence locker (with the `/recap` link), and house rules.
- **Navigation (Stage 7):** bottom nav and expanded sidebar show **Home · Train · Crew · Feed** (floating glass bar, lime active item). Profile moved from the nav to the avatar button in the Home header; Recap is linked from the Home Evidence Locker and the Crew page.
- **Session + check-in:** three loggers share the same check-in pipeline:
  - The legacy pre-decided plans (no matching saved `todaySession`) use the circular lime deadline-based timer (Full / Minimum / Tiny tabs, start / pause / resume / reset), exercise list with the current move highlighted, manual log bottom sheet (exercise chips, duration chips, notes, optional photo filename), and manual **Check in** once the timer finishes.
  - **Set logger (Stage 7):** big lime progress ring (% sets completed), tier badge, session name, small elapsed timer, per-set checklist (prefilled editable reps + lime check button), optional 60s rest pill, Skip exercise / Restore, portaled sticky bottom bar with **Finish session** + **Skip exercise**.
  - **Timer fast lane (Stage 7):** simple circular timer with **Start timer / Pause / Resume / Reset timer** and an always-enabled **Done** for timer templates (10-min walk, 10-min stretch, Mobility reset).
  - A completed check-in shows the celebration screen — "Checkmark secured. No cap." — with the mapped identity line, streak and receipt. Every tier is still exactly one checkmark that protects the streak.
- **Not today bottom sheet:** "Not today. No guilt. We'll keep your spot." with **Rest today** and **Actually, tiny version?**. Rest days are a valid, no-shame entry (moon, never a red X); they keep the streak safe without adding to it, and a Tiny/Full session later the same day swaps the rest entry out.
- **Streaks and evidence:** pure, derived streak math from check-in history. Full, Minimum and Tiny each count as +1 and the same checkmark. Evidence = workout checkmarks banked (rest days and grace-covered days don't inflate it). A grace-covered day bridges the streak like a rest day (+0, never breaks).
- **Grace tokens (Stage 2):** two crew-funded saves per calendar week (Monday reset). Spend one from the Crew board to cover a missed day for yourself or a squadmate — the board lists open missed days in the current week (clamped to the profile's `startedOn`) with a **Cover** action. Each spend shows a toast and updates the shield pips, the covered-this-week list and the streak immediately. When both tokens are used the board says they refill Monday and disables covering.
- **Never miss twice (Stage 2):** if yesterday was missed and today has no entry, Home shows the **Comeback mode** banner ("Never miss twice, chat."), the Today card swaps the main CTA to an auto-shortened **Minimum** comeback session (with a link to cover yesterday with a grace token), and `/session` redirects straight to `/session/minimum`. A saved custom plan stays stored and is skipped during the comeback — Home notes it "stays ready for your next regular day." Finishing that session shows a **Comeback secured** callout on the celebration and a calmer welcome-back banner on Home. Covering yesterday with grace or logging a rest day resolves it too; rest days hide the comeback banner.
- **Recap (Stage 2):** live rolling 7-day view (oldest → today): big numbers ("N times. N receipts."), You vs. Crew cards, streak + grace-used pills, a 7-day grid (lime checkmark, dashed open slot, shield for grace, moon for rest), and a shareable recap card preview. **Share** uses the native share sheet with a generated 1080×1350 PNG when available, and otherwise downloads `showed-up-recap-<date>.png`; cancelling the sheet shows a friendly status.
- **Pixel Bot (Stage 3):** a 16×16 pixel-art companion drawn as inline SVG (no image assets) that reacts to your day with **nine moods** — Just Chilling, Tapping Foot, Fed, Locked In, We're So Back, Side-Eye, Malding, Melting and Sleeping. It lives in a Home card (96px bot, mood chip, one rotating bubble line every 6 seconds, poke interaction), inline on Recap (48px + chip), as a 160px celebration bot in the comeback callout, as a compact strip at the top of the expanded desktop sidebar, and as a live preview in Profile's dev controls. Forcing any mood from **Profile → Force a Pixel Bot mood.** updates Home, Recap, the sidebar and the preview for the rest of the browser session. The bot is always on and never gated by Roast Mode.
- **Crew (Stage 4):** live crew creation & join-by-code (`SHOWUP-XXXX`), shared weekly goal + progress bar, deterministic simulated squadmates (`simulated: true`, **demo data** — ~60% daily check-in chance, random morning time & tier, occasional rest day), per-member board (`✅ Full/Minimum/Tiny`, `⏳ not yet`, `🛡️ grace`, `😴 rest`), live **Nudge** button → toast, grace-token spending from the board, **Copy / Share invite**, **Roast Mode** toggle (crew nudge/toast copy only — never changes Pixel Bot's core tone, never public), and automatic **48h Hype Mode** override after returning from a 3+ day break.
- **Home crew strip & Recap crew total (Stage 4):** Home shows live checked-in count and highlighted avatars for simulated squadmates plus live crew status copy (`Crew is 1 away. Be fr.`, `X of Y pulled up. Who's next?`, etc.). Recap's crew total counts all crew members' workout check-ins across the rolling 7-day window.
- **Notifications (Stage 5):** Browser Notification API scheduler running while the app is open (`useNotificationScheduler` + pure `evaluateNotification`). Triggers: **show-up time reminder**, **+30m nudge** (respects Roast / 48h Hype mode), **return-after-miss comeback**, and **crew goal hit**. Strictly enforces **quiet hours (10:00 PM – 5:59 AM local)** and **max 1/day except comeback**.
- **Profile:** real saved setup (`Default: …` header, mapped identity line, Daily time with an **Edit** button that opens the reusable `ClockPicker` sheet, Edit setup, Reset data with inline confirm), live grace-aware evidence totals, weekly grace-token pill, display-mode control, token palette, **Roast Mode** switch, crew invite/leave controls, **Browser notifications** switch (**Send test**, quiet-hours status, recent reminder log), the **Force a Pixel Bot mood** dev controls, Stage 4 demo helpers (**Trigger/Clear 48h Hype**, hidden **Switch profile** dev toggle), and a Stage 7 feature-status list.
- **PWA & polish (Stage 5):** Web App Manifest (`frontend/public/manifest.webmanifest`, linked in `index.html`), hydration loading state in `RequireProfile`, Crew empty state (create/join after leaving), ≥44px tap targets on interactive controls, `focus-visible` lime rings, dark/lime contrast tokens, and `prefers-reduced-motion` support.
- **Train tab (Stage 7):** Today's session card (saved plan summary, **Start**, **Edit session**), **Templates** (8 prebuilt quick starts + your saved templates, tap to preview, **Use today**), and the **Exercise library** (50 seeded exercises + custom exercises at the top, search, muscle and equipment filter chips, quick `+`, detail sheet with **Add to today's session**, **+ New exercise** sheet).
- **Session builder (Stage 7):** bottom sheet reached from the Home Today card pencil or Train's **Edit session** — editable name, multi-select exercise picker, inline set/reps editing with 44px steppers, **+ Add set / − Remove set**, drag-handle (plus up/down buttons) reorder, remove exercise, live **Est. duration** and **This counts as: Full / Minimum / Tiny** badge, **Save as today's plan** and **Save as template**.
  - **Feed:** `/feed` shows newest crew-visible session posts, with All/Following and Today/This week filters, expandable exercise lists, optional photos and toggleable likes. Private posts stay out of the feed.
  - **Persistence:** profile, crew, check-ins, grace uses, simulated crew activity, nudges, notifications, streak summary, custom exercises, today's session, templates, posts and likes live under `showedup_state_v1b` (store version 7). The prior `showedup_state_v1` envelope migrates forward.
- **Backend:** zero-dependency local Node HTTP server plus a Vercel Node.js function entrypoint for `GET /api/health`. The frontend is local-first and does not call the API.

---

## Project structure

```
showed-up/
  README.md
  .gitignore
  vercel.json             # Vercel Services and shared-domain rewrites
  backend/
    package.json
    server.mjs          # zero-dependency Node HTTP stub: GET /, GET /api/health
    api/index.mjs       # Vercel Node.js function entrypoint
  frontend/
    index.html
    package.json
    package-lock.json
    tsconfig.json
    vite.config.ts
    tailwind.config.js  # design tokens live here
    postcss.config.js
    public/
      favicon.svg
      manifest.webmanifest
    src/
      main.tsx
      App.tsx                    # routes + RequireProfile guard + streak refresh
      index.css                  # base styles, .card/.btn-*/.input/.textarea, Pixel Bot styles, keyframes
      vite-env.d.ts
      store/appStore.ts          # Zustand + persist (showedup_state_v1b, version 7)
      data/exercises.ts          # 50 seeded exercises, 8 prebuilt templates, duration/tier/reps helpers
      hooks/useMediaQuery.ts
      hooks/useShellLayout.ts    # layout context: mobile | phone | expanded
      hooks/useTodayKey.ts       # local date key, rolls over at midnight/focus
      hooks/useSheetHost.ts      # portal host context for sheets, toasts, logger action bar
      hooks/useBotMood.ts        # live clock tick + live/forced Pixel Bot mood
      hooks/useNotifications.ts  # Stage 5 while-open Notification API scheduler
      lib/types.ts               # Profile, Crew, CheckIn, StreakState, LibraryExercise, TodaySession, SavedTemplate…
      lib/defaults.ts            # Stage 6 default modes, legacy label mapping, identity map, roundToNext5Min
      lib/date.ts                # local date keys, 12h time, clock formatting, ids
      lib/sessionTemplates.ts    # 3 plans × 3 tiers pre-seeded templates (legacy default sessions)
      lib/streak.ts              # derived, grace-aware streak, evidence and same-day rules
      lib/grace.ts               # weekly grace tokens: week key, window, budget, spend rules
      lib/comeback.ts            # consecutive-miss detection → comeback pending/secured
      lib/recap.ts               # rolling 7-day grid, headline and card lines
      lib/shareCard.ts           # SVG recap card → PNG, native share + download fallback
      lib/crew.ts                # crew builder, simulated squadmates (demo data), weekly/7d counters
      lib/roastCopy.ts           # Roast Mode, Supportive & 48h Hype copy banks + crew status copy
      lib/notifications.ts       # quiet hours, 1/day cap, 4 trigger evaluators, browser API helper
      lib/botMoods.ts            # 9 moods, labels, copy banks, poke lines, mood engine
      lib/botArt.ts              # 16×16 pixel grids per mood, palette, fx cells
      lib/navigation.ts          # Stage 7 nav items: Home · Train · Crew · Feed
      lib/shellLayout.ts
      components/Shell.tsx       # mobile, phone canvas, expanded layouts + sheet host
      components/Sidebar.tsx
      components/BottomNav.tsx
      components/LayoutToggle.tsx
      components/BrandMark.tsx
      components/ScreenHeader.tsx
      components/PreviewBadge.tsx
      components/BottomSheet.tsx # accessible portalled sheet (focus trap, Esc, scroll lock)
      components/Toast.tsx       # portalled role="status" toast (auto-dismiss 4.2s)
      components/ClockPicker.tsx # Stage 6 analog + digital time picker (onboarding + Profile)
      components/ManualLogSheet.tsx
      components/CheckInCelebration.tsx # celebration + lg comeback Pixel Bot callout
      components/PixelBot.tsx    # inline-SVG 16×16 bot renderer, layers, overlays, IO pause
      components/PixelBotCard.tsx # Home bot card: rotating bubble, poke, mood chip
      components/SessionBuilderSheet.tsx # Stage 7 Hevy-style builder (picker, sets, reorder, save)
      components/SetSessionLogger.tsx    # Stage 7 set checklist logger (ring, rest pill, skip/restore)
      components/TimerSessionLogger.tsx  # Stage 7 timer fast lane (walk / stretch / mobility reset)
      pages/HomePage.tsx
      pages/SessionPage.tsx      # active-plan redirect + legacy timer / custom loggers / celebration
      pages/TrainPage.tsx        # Stage 7 Train tab: today card, templates, library, sheets
      pages/FeedPage.tsx         # Crew feed, filters and likes
      pages/CrewPage.tsx
      pages/RecapPage.tsx
      pages/ProfilePage.tsx
      pages/OnboardingPage.tsx
```

---

## Run it

### Frontend

```powershell
cd frontend
npm install
npm run dev
# open http://localhost:5173
```

Phone on the same Wi-Fi:

```powershell
npm run dev -- --host
# open the Network URL printed by Vite on your phone
```

Production build (must pass clean):

```powershell
npm run build
```

### Backend (optional stub)

```powershell
cd backend
npm start
# GET http://localhost:8787/api/health
```

The backend has no dependencies and is not required to run the frontend. It exists as the `backend/` half of the requested project layout; all app state is local-first in `localStorage` (no real auth, multiplayer or remote sync).

---

## Design tokens (non-negotiable, mirrored in `tailwind.config.js`)

| Token | Value | Tailwind name |
| --- | --- | --- |
| App background | `#050706` | `bg-app` |
| Top glow gradient | `#101A10` (radial fade to transparent) | `bg-top-glow` |
| Card gradient | `#0E1410` → `#151F16` | `bg-card-gradient` |
| Accent (lime) | `#B7FF00` | `bg-lime` / `text-lime` |
| Main text | `#F4F7F2` | `text-cream` |
| Secondary text | `#A4AEA5` | `text-muted` |
| Card border | `white @ 9%`, 1px | `border-line` |
| Main button text | `#101800` on lime | `text-ink` |
| Font | `Gilroy`, fallback `Manrope` (Google Fonts) | `font-sans` |

- **Type scale:** display 34–40px extrabold · heading 20–24px bold · body 15–16px · caption 12–13px secondary.
- **Main button:** lime, `#101800` text, full width, 54px tall, 14px radius.
- **Small action:** lime pill (`.btn-pill`). **Secondary:** translucent dark, white text, thin 9% border (`.btn-secondary`).
- **Cards:** 18px radius, 18px padding, 12px or 16px gaps between cards (including the 2-column grid gutters in expanded desktop).
- **Bottom bar:** floating, rounded 24px, glass (`backdrop-blur`), active item lime.
- Dark only. Every screen gets the `#101A10` radial top glow from the shell.
- No external image assets anywhere — emoji, shapes, CSS and inline SVG only.

---

## Stage 0 sensible calls / notes

- **Project folder:** `Adith/showed-up/` (hyphenated), with the Vite app in `frontend/` and the zero-dependency stub in `backend/`.
- **Tablet widths (640–1023px):** the spec defines mobile `<640px` and desktop `≥1024px`. Widths between use the mobile layout (never a half-broken desktop): the page background stays full-bleed, content is capped at `640px` and centered so line lengths stay readable, and the floating nav stays `398px` wide and centered. The phone-canvas desktop mode begins at `1024px`.
- **Mobile always wins:** `resolveShellLayout(isDesktop, desktopExpanded)` returns `mobile` whenever the viewport is below `1024px`, even if the saved state says `desktopExpanded: true`. Shrinking the window back under `1024px` never leaves a half-expanded shell.
- **Tailwind v3.4:** chosen so design tokens live in `tailwind.config.js` as requested (Tailwind v4 is CSS-first).
- **One storage key:** the desktop/mobile-preview choice lives inside the same Zustand persisted store as all app state, under `showedup_state_v1`. Stage 0 wrote only `desktopExpanded`; those saves still load (missing fields merge from defaults) and are upgraded on the next write. No extra localStorage keys are created.
- **Phone canvas height:** `h-dvh` / `min-h-dvh` on the 430px canvas with 36px radius, 1px `white @ 9%` border and a soft lime-tinted glow. The inner page scrolls inside the canvas, so the bottom nav, sheets, toasts and the logger action bar float inside the phone too.
- **Expanded vs. canvas sizing:** pages read shell layout via `useShellLayout()` instead of viewport breakpoints for 2-column card grids, because CSS viewport media queries would wrongly trigger 2 columns inside the 430px canvas on a desktop monitor. No page content uses `sm:` / `lg:` prefixes.
- **Scroll on route change:** each navigation resets the relevant scroller to the top (window on mobile/expanded, inner container in phone preview).
- **Focused flows:** Onboarding and Session hide the floating bottom nav so the flow stays distraction-free; the expanded desktop sidebar stays available.
- **Versions:** React 19, React Router 7 (declarative mode), Zustand 5, Vite 8, Tailwind CSS 3.4, lucide-react icons; installed dependency tree reported 0 vulnerabilities by `npm audit` at Stage 0.
- **Backend:** included as a tiny zero-dependency Node HTTP stub (`backend/server.mjs`) because the requested layout includes `backend/` + `frontend/`; core persistence remains `localStorage` per spec and real auth/backend is out of scope.

---

## Stage 1 sensible calls / notes

- **4 taps to Home:** default mode, time and plan options auto-advance to the next step (time is confirmed with **Continue**), and step 4 starts with `Ace` / `Day Ones` prefilled, so a fresh user only taps **Let's cook.** to finish. Pressing Back or "Back home" never traps anyone; editing from Profile reopens the same 4 steps prefilled with the saved answers and keeps check-in history.
- **Three plans, and a real time picker:** the three pre-seeded plans — Starter circuit, Walk + mobility, Stretch reset — each have Full 20 / Minimum 10 / Tiny 5 minutes and their own exercise list. The plan picked as the bare-minimum move decides the legacy pre-decided Full, Minimum and Tiny sessions. Stage 1 originally used six time-preset chips to avoid a time picker; **Stage 6 replaced them with the analog + digital `ClockPicker`** (see Stage 6 notes).
- **Default mode = avatar:** each of the four Stage 6 default modes maps to one emoji (`🔒`, `🌿`, `🕯️`, `👟`) so no extra step is needed. Legacy saved avatars still render as-is.
- **Crew at onboarding:** finishing onboarding creates the crew with you plus three simulated demo squadmates (Maya, Jordan, Sam — `simulated: true`) and a `SHOWUP-XXXX` invite code.
- **Streak rules (derived, never hand-edited):** Full, Minimum and Tiny are each `+1` (Tiny = Full). A rest day adds `0` but never breaks the run. Today is always open until it ends; any unlogged past day breaks the current streak. `longest` comes from the full history. The persisted `streak` is a summary recomputed on every check-in and on every protected route mount / day rollover — opening `/profile` directly on a new day still shows the right number.
- **One entry per date:** logging a workout on a rest day replaces the rest entry; duplicate same-day rows (if imported or seeded) resolve to the workout first. `recordCheckIn` refuses to overwrite an existing workout; `logRest` refuses to overwrite any existing entry.
- **Evidence = workout checkmarks:** rest days are valid but never add to the evidence count. Copy stays "checkmark(s)" — no calories, weight or performance metrics anywhere.
- **Legacy session timer:** deadline-based (`Date.now() + remaining * 1000`) and re-synced every 250ms, so throttled background tabs don't drift. Pause stores the remaining seconds, Reset restores the full tier duration, and switching tier tabs resets the timer. When it reaches `00:00` the primary CTA becomes **Check in**, which logs the full plan at the tier duration. (Stage 7 saves custom plans with `todaySession`, which open the loggers described below instead.)
- **Manual log sheet:** exercise chips start all selected and toggle off; duration chips are `5 / 10 / 15 / 20 / 30` plus the tier's own duration; notes are capped at 200 chars. The optional photo stores only the file name — no image bytes are stored or uploaded (local-first demo).
- **`exercisesDone` extension:** `CheckIn` keeps every spec field and adds optional `exercisesDone?: string[]` so chips and "2 moves logged" can be shown. Entries without it still render fine.
- **Not today:** **Rest today** writes today's rest entry and flips the Today card to a calm rest state (moon, no red X, no guilt copy, streak preserved) with an "Actually, tiny version?" shortcut. **Actually, tiny version?** routes to `/session/tiny`; finishing it swaps the rest entry for a real checkmark.
- **Already checked in:** Home swaps the Today card to a "You showed up today." receipt (tier, duration, moves, notes, photo name, identity line) and Session routes show "Already showed up." One checkmark per day is the win.
- **Bottom sheets:** a single `SheetHostContext` decides where sheets portal — the viewport on mobile/expanded, or inside the 430px phone canvas on desktop preview. The same host also renders `Toast` and the Stage 7 logger action bar, so overlays always stay inside the phone canvas. `BottomSheet` handles dialog semantics, initial focus, Tab trapping, Escape, backdrop click, focus restore and body scroll lock. Sheets float 12px above the bottom edge and are capped at `calc(100dvh - 24px)` with internal scrolling, so every sheet fits on short phones (320px tested).
- **Header copy adapts under 360px:** the streak pill drops the words "day streak" and shows the flame + number so the greeting is never truncated; the full phrase remains in its accessible label.
- **Profile reset:** "Reset data" needs an inline confirm. It clears profile, crew, check-ins, streak, custom exercises, today's session and custom templates (and any forced bot mood / session-only helpers) but keeps `desktopExpanded`, then returns to onboarding.

---

## Stage 2 sensible calls / notes

- **Grace tokens are crew-funded, 2 per week:** the budget is counted from `graceUses` rows whose `weekKey` matches the current Monday-based week (`YYYY-MM-DD` of that Monday) against `crew.graceTokensTotal` (2). Weekly counts roll over automatically on Monday without a migration — `refreshStreak` and every derived summary just look at the current `weekKey`. `crew.graceTokensUsed` and `streak.graceTokensThisWeek` are persisted summary mirrors kept in sync on every change.
- **Who can be covered, and when:** the open window is yesterday plus any earlier day of the current week, clamped to the profile's `startedOn` (the day onboarding finished, or the earliest check-in for older saves). So on a Tuesday you can only cover Monday; on a Monday you can still cover the Sunday that just ended (with the fresh week's tokens). A fresh profile has nothing to cover.
- **Spend rules (`checkGraceSpend`):** rejects `no-tokens` (budget exhausted), `not-eligible` (outside the window / before `startedOn` / future), `already-covered` and `already-checked-in` (a rest day counts as checked in, so it can't be "covered" again). On success a `GraceUse` is appended and the streak/board recompute immediately.
- **Grace in the streak:** a grace-covered day bridges like a rest day — `+0` evidence, never breaks the run, and a real check-in on the same date always wins over grace. Longest streak walks the whole history with the same bridges.
- **Never miss twice:** misses are counted backwards from yesterday, stopping at a check-in, rest, grace-covered day, or before `startedOn`. `comebackPending` = at least one miss and no workout/rest today; `comebackSecured` = at least one miss and a workout logged today. Today being open never counts as a miss by itself. Covering yesterday with grace cancels the pending state.
- **Auto-shortened comeback:** pending → the Home primary CTA reads "Start 10-min comeback" and routes to `/session/minimum`, and `/session` (plus Train's **Start**) redirects to `/session/minimum` (otherwise to today's saved session tier, or Full). The Minimum session shows a "Never miss twice, chat." notice and an "Auto-shortened for your comeback" subtitle; its check-in swaps the celebration to the **Comeback secured** callout and Home to the calm secured banner. Logging a rest day also resolves the pending state and suppresses both banners. A saved custom plan is not deleted by comeback: it stays in `todaySession`, Home says it "stays ready for your next regular day", and it opens again once the comeback check-in is logged.
- **7-day Recap window:** rolling, oldest → today, never calendar-week locked, so the last receipt is always "today". Cell priority: workout checkmark → rest → grace → open slot; today's open slot is labeled "open slot, not checked in yet" rather than a miss. Crew total includes self + simulated members (Stage 4).
- **Share card:** built as an inline SVG (brand, name chip, weekly receipt range, big headline, identity line, 7 bars, 3 stats, tagline), rasterized on a canvas to a 1080×1350 PNG blob. `shareRecapCard` prefers `navigator.share({ files: [png] })` when `canShare({ files })` is supported; an `AbortError` (user closed the sheet) shows "Share canceled. The card is still here." without downloading; any other error or missing Web Share API falls back to downloading `showed-up-recap-<endDate>.png` (SVG fallback if rasterizing fails). Status messages are announced in a `role="status"` line.
- **Toasts:** `Toast` portals into the same sheet host (inside the phone canvas on desktop preview), uses `role="status"`, and auto-dismisses after 4.2s. Grace spends show either "Plot armor activated." with the protected day count (self) or "Your crew covered {Name}. That's love."
- **Copy guardrails:** all grace/comeback copy stays supportive; the only "cook" usage is positive ("Let's cook", "We cooked"), and none of the banned words or body/weight/calorie framing appear.
- **Migration:** persisted store version 2 → 6 over time. Older saves without `graceUses` get `[]`; older profiles without `startedOn` get the earliest check-in date (or today when there is no history) and the streak is recomputed with grace context. Stage 0 saves (only `desktopExpanded`) still boot to onboarding.
- **Expanded desktop:** Recap puts the numbers + 7-day grid on the left and the share card preview + Share + banner on the right; Crew puts Grace + shared-goal preview on the left and the board + invite + Roast controls on the right. On the 430px phone canvas and on mobile everything stays single-column.

---

## Stage 3 sensible calls / notes

### Mood engine — exact priority

`deriveBotMood` in `lib/botMoods.ts` is a pure function. `useBotMood()` re-evaluates it on every render, on a 20-second clock tick, and whenever the tab regains focus or visibility. Inputs come from the same derived selectors as the rest of the app: today's check-in, `getLiveStats(...).streak.current`, and `getComebackStatus(...).consecutiveMisses` (grace-covered days, rest days and days before `startedOn` never count as misses). The first matching rule wins:

| Priority | Condition | Mood | Chip label |
| --- | --- | --- | --- |
| 1 | Rest day logged for today | `resting` | `SLEEPING` |
| 2 | Workout logged today **and** ≥ 1 consecutive miss before it | `comeback` | `WE'RE SO BACK` |
| 3 | Workout logged today **and** current streak ≥ 3 | `hype` | `LOCKED IN` |
| 4 | Workout logged today | `happy` | `FED` |
| 5 | Not checked in and **before** your show-up time (even if earlier days were missed) | `waiting` | `JUST CHILLING` |
| 6 | Not checked in, at/after show-up time, 0 misses | `impatient` | `TAPPING FOOT` |
| 7 | At/after show-up time, 1 miss | `sus` | `SIDE-EYE` |
| 8 | At/after show-up time, 2 misses | `angry` | `MALDING` |
| 9 | At/after show-up time, 3+ misses | `sad` | `MELTING` |

The show-up time boundary is exact: `06:59:59` with a `07:00` slot is still `waiting`; at `07:00:00` it flips to `impatient`. A rest day logged today beats everything, and a checked-in comeback beats `hype` even on a 3+ day streak.

### Mood reference — art, motion and copy

| Mood | Label | Art & CSS animation | Copy bank |
| --- | --- | --- | --- |
| `waiting` | Just Chilling | Neutral face, gentle bob (2s) | 4 lines |
| `impatient` | Tapping Foot | Flat mouth, body sway (1.7s) + right-foot tap (1.2s) | 4 lines |
| `happy` | Fed | 2×2 lime eyes + smile, bob (2.2s) + blink every 4s | 4 lines |
| `hype` | Locked In | Toothy grin, 3 four-cell lime sparkles (1.1s) + bounce (0.6s) | 5 lines |
| `comeback` | We're So Back | Wide grin, 4 sparkles, 10 confetti pieces + burst ring (1.5s) + bounce (0.6s) | 4 lines |
| `sus` | Side-Eye | Squint eyes that glance sideways (3.8s) | 4 lines |
| `angry` | Malding | Angled brows, 2 steam puffs (0.95s) + jitter (0.16s) | 6 lines |
| `sad` | Melting | Droopy eyes, droop (3.8s) + single falling tear (2.4s) | 6 lines |
| `resting` | Sleeping | Closed eye lines, slow breathe (3.6s) + three floating z's (2.4s) | 3 lines |

- **Copy banks:** 40 mood lines (all unique across moods) plus 5 poke lines. Guardrails hold across every bank: no banned slang, no body/weight/appearance jokes, no calorie or medical claims. The only "you're cooked" phrasing is the sad bank's deflecting "You're cooked? Nah. I'm just sad." Happy, hype and comeback banks never contain angry or sad copy — a mood can only ever speak its own lines.
- **Bubbles:** Home shows one bubble at a time. Mood lines rotate in order every 6 seconds (`BUBBLE_ROTATE_MS = 6000`) and wrap with no immediate repeat. When the mood flips, the bubble resets to the new mood's first line during the same render (no stale old-mood copy frame), and the chip label swaps with it.
- **Poke:** Tapping the bot pod plays a 420ms squish (`pokeSignal` + `bot-squish` one-shot) and shows the next poke line. Pokes cycle all five lines without repeating back-to-back, each poke gives that line a fresh 6-second window, and then mood lines resume. The poke button is labelled "Poke Pixel Bot".
- **Where the bot appears:** Home card (md 96px, with chip + bubble), Recap summary card header (sm 48px inline pod + chip), the comeback celebration callout (lg 160px + chip, always fixed to `comeback` so the celebration never shows a forced mood), the expanded desktop sidebar (sm 48px strip under the brand + chip), and the Profile dev preview (md 96px + chip). Home, Recap, the sidebar and the preview follow the live-or-forced mood; the onboarding screen has no bot.
- **Art & rendering:** every mood is a 16×16 grid in `lib/botArt.ts` mapped onto the locked palette (`B #151F16`, `b #0E1410`, `L #B7FF00`, `W #F4F7F2`, `S #A4AEA5`) and rendered as one inline-SVG `<rect>` per painted cell with `shapeRendering="crispEdges"` — zero image assets. Animated cells (blink, glance, foot tap) live in their own `<g>` layers; overlays (sparkles, steam, tear, zzz, burst, confetti) are separate elements. All motion is CSS keyframes in `index.css`; there is no JS animation loop.
- **Dev controls:** Profile → **Force a Pixel Bot mood.** has Auto (live) plus the nine moods, each ≥ 44px tall (`2` columns on mobile/phone canvas, `5` columns in expanded desktop), with a live preview, chip, `aria-pressed` buttons and a `role="status"` line announcing the forced or live mood. The override is `devBotMood` in the Zustand store: **session-only** — excluded from `partialize`, never written to `localStorage`, gone after a reload, and cleared by Reset data. Forcing a mood only switches which of the nine bots is shown; it never mixes copy between moods.
- **Always on, never gated:** `profile.roastMode` does not hide, mute or restyle the bot. Roast Mode (Stage 4) is opt-in, crew-only copy; the bot stays in its own supportive/funny tone.
- **Performance & accessibility:** standalone bots expose `role="img"` and `aria-label="Pixel Bot, mood: <mood>"`; the Home bot is `aria-hidden` inside its labelled poke button, and bubbles use `aria-live="off"` so the 6-second rotation doesn't interrupt screen readers. An `IntersectionObserver` marks off-viewport bots `data-paused="true"` / `.pixel-bot--paused` and resumes them when scrolled back. The global `prefers-reduced-motion: reduce` rule collapses every bot animation to `0.01ms` / 1 iteration while the bot and copy stay fully visible.

---

## Stage 4 sensible calls / notes

- **Simulated crew = demo data:** non-self squadmates (`Maya`, `Jordan`, `Sam`) carry `simulated: true` and are labeled `Sim` on the board. `rollSimulatedEntry` deterministically rolls ~60% workout check-ins (random morning time `05:45–09:44`, random `full`/`minimum`/`tiny` tier) and ~8% rest days per day across the rolling 7-day window so reloads stay stable. A **Sim check-in** button on the Crew board lets testers immediately check in the next lagging squadmate and watch the progress bar advance.
- **Shared weekly goal vs. Recap total:** the Crew shared weekly goal bar tracks the current Monday-based week (matching the grace-token reset). The Recap crew total tracks the rolling 7-day window (matching Recap's 7-day grid). Both include Full/Minimum/Tiny across self + simulated members; rest and grace never inflate workout counts.
- **Grace respects simulated check-ins:** `memberMissedDates` and `checkGraceSpend` ignore days where a simulated squadmate actually checked in or rested, so you can only spend grace tokens on genuinely open missed days.
- **Roast Mode guardrails:** opt-in (`profile.roastMode`), crew-only, never public, and never alters Pixel Bot's mood or tone. Roast nudges use the approved bank with `{time}` formatted from the profile's show-up slot; no banned words, body/weight insults, or medical/calorie framing.
- **48h Hype Mode after 3+ day break:** when `recordCheckIn` logs a workout with `consecutiveMisses >= 3` prior to today, `profile.hypeUntil` is set 48 hours ahead. While active, `effectiveNudgeMode` forces crew nudge copy to supportive **Hype** lines even if Roast Mode is toggled on. A **Trigger / Clear 48h Hype** helper in Profile's dev controls makes this easy to test immediately.
- **Crew create / join / leave:** leaving a crew keeps your personal profile and check-ins intact and shows the Crew create/join flow (preset goals `12 / 16 / 20`). Joining by code creates a local demo squad with that code (no backend sync).
- **Hidden "Switch profile" dev toggle:** lives behind the **Switch profile** button inside Profile → Dev controls. It stores a session-only `activeMemberId` (not persisted) that previews sending crew nudges as another member and displays a banner on Crew with a one-tap switch back.
- **Storage version 4 → 6:** `showedup_state_v1` migrates Stage 0–5 saves automatically, adding `simulatedCheckIns` (populated for the rolling 7-day window when a crew exists), `crewNudges`, and Stage 7's `customExercises: []`, `todaySession: null`, `customTemplates: []`. `devBotMood` and `activeMemberId` remain session-only.

---

## Stage 5 deliverables (still live)

### Stubs & demo data (explicitly out of scope for backend)
- **Backend API (`backend/server.mjs`):** Zero-dependency Node.js stub serving `GET /` and `GET /api/health` on port `8787`. All product state lives in `localStorage` under `showedup_state_v1`.
- **Simulated crew (`simulated: true`):** Non-self members (`Maya`, `Jordan`, `Sam`) are deterministic demo data (~60% daily morning workout check-in rate, ~8% rest day rate). No real multiplayer or remote sync.
- **Invite codes & photo log:** Join-by-code spins up a local demo squad with the entered code; manual-log photo attachments store only the filename string (no bytes uploaded).

### Browser notification limitation
Web notifications use the standard browser **Notification API** scheduled every 60 seconds **while the app tab is open**. True background push (delivering alerts when the browser or app is completely closed) requires a dedicated Web Push server, VAPID keys and push subscriptions, which are out of scope for this local-first build. Quiet hours (`10:00 PM – 5:59 AM` local) and the `max 1/day except comeback` rule are enforced inside `evaluateNotification`.

---

## Stage 6 sensible calls / notes

### Copy reset: calm where it counts, voice everywhere else

Onboarding is now flat, calm and confident: one idea per screen, no slang in titles, no "era", no "pullin' up". Slang lives only in the Pixel Bot, Crew copy, notifications and (Stage 8) the feed.

| Step | Title | Subtitle |
| --- | --- | --- |
| 1 | Set your default. | This is how the app talks to you. Change it later. |
| 2 | When do you usually move? | Pick a time you can actually hit. Not your ideal time. |
| 3 | What counts on a bad day? | The version you can do on your worst day. It still protects your streak. |
| 4 | Assemble the squad. | Small crew, quiet accountability. Name your squad to wrap up. |

- **End CTA:** **Let's cook.** (kept).
- **Default mode → identity map:**

| Option (Step 1) | Identity used on Home, celebration and Recap | Avatar | Blurb |
| --- | --- | --- | --- |
| Locked in | someone who trains daily | 🔒 | Most days, same slot, keep it simple. |
| Low-key consistent | someone who shows up most days | 🌿 | Quiet rhythm. No big announcements. |
| Slow burn | someone who's in it for the long run | 🕯️ | Building the habit one week at a time. |
| Just move | someone who just moves | 👟 | Five minutes counts. Keep the door open. |

- **Header line:** Home and Profile show `Default: <option>` mirroring the chosen option exactly (`Default: Locked in`, `Default: Low-key consistent`, `Default: Slow burn`, `Default: Just move`). The mapped identity sentence ("You're someone who trains daily.") appears on the check-in celebration, Recap share card and Profile.
- **Legacy label mapping:** old saves keep their stored `identityStatement`, and `normalizeDefaultLabel` / `identityForDefault` map it at read time. `I'm that person` → Locked in; `Certified shower-upper` → Low-key consistent; `Lowkey locked in` → Locked in; the retired legacy onboarding phrasing (matched by prefix, never present in source) → Slow burn; any unknown/blank value falls back to Locked in. `formatDefaultHeader` then renders the current label.
- **Copy guardrails:** the words "era", "gyat", "rizz", "skibidi", "pick me" and "simp" are not used in app copy; no "pullin' up" in onboarding titles; no body/weight/appearance insults, protected-trait jokes, medical claims or calorie targets. The only "you're cooked" line is the sanctioned sad-bot line "You're cooked? Nah. I'm just sad."

### ClockPicker (`components/ClockPicker.tsx`)

Replaces the preset chips on onboarding Step 2 and is reused in **Profile → Daily time → Edit** (sheet title "When do you usually move?", button **Save time**, toast "Daily time updated."). It is one shared component, never a native `<input type="time">`.

- **Analog face:** centered inline-SVG clock rendered at 228×228px (spec 220–240px; viewBox 232) with a `#0E1410` face, thin lime ring, 12 hour ticks, lime hour + minute hands and a center dot. Hands animate smoothly on changes.
- **Direct manipulation:** drag either hand with pointer events (works for touch and mouse) — the minute hand snaps to 5-minute steps and the hour hand snaps to 1-hour steps; tapping the dial jumps whichever hand is active. The hour hand tracks minutes continuously (e.g. 7:30 sits halfway between 7 and 8).
- **Digital readout + meridiem:** big bold two-digit hour and minute (cream `#F4F7F2`, active digit highlighted) with two small **AM / PM** pills to the right — the active one is lime. Tapping the hour or minute number selects that hand.
- **Steppers:** `− Hour +` and `− Minute +` rows with 44px buttons; minute steps by 5. Below 360px the two stepper rows stack so 320px screens never overflow.
- **Shortcuts:** `6:00 · 7:00 · 8:00 · 12:00 · 18:00 · 20:00` pills.
- **Keyboard:** arrows move the selected hand (hour ±1, minute ±5); Tab cycles hour → minute → AM/PM; Enter/Space on AM/PM toggles it.
- **Defaults:** a fresh onboarding opens at the current time rounded **up** to the next 5-minute mark (`roundToNext5Min`: any leftover seconds or milliseconds push to the next 5, e.g. `07:00:01 → 07:05`, `07:04:59 → 07:05`; invalid date falls back to `07:00`). Editing from Profile prefills the saved time.
- **Continue:** on Step 2 **Continue** is enabled only once a time is set; because a valid default time always exists, it is enabled from the start unless the value is ever cleared. Step 1 (mode) and Step 3 (plan) still auto-advance; Step 2 and Step 4 do not.
- **Fit:** verified at 320px, 390px and inside the 430px phone canvas with zero horizontal overflow.

---

## Stage 7 sensible calls / notes

### Navigation & profile

- Bottom nav and expanded sidebar both read the shared `navItems` list in `lib/navigation.ts`: **Home · Train · Crew · Feed**. The bar stays floating glass with a lime active item.
- **Profile** is now the small avatar button in the Home header (`aria-label="Open Profile"`). `/profile` keeps the same shell and previous contents (setup, edit time, notifications, bot dev controls, reset, etc.) and lists Stage 0–7 as live. **Recap** stays reachable from the Home Evidence Locker link and the Crew page.

### Train tab (`pages/TrainPage.tsx`)

- On expanded desktop Train is two columns: Today's session + Templates on the left, Exercise library on the right. On mobile and the 430px phone canvas it's a single column.
- **Today's session card:** shows the saved `todaySession` name, tier badge, `N exercises · M sets · ~X min` line (plus `· timer fast lane` for timer templates), up to 4 exercise chips (+ `+N more`), **Start** and **Edit session**. With nothing saved it reads "No custom session yet" with guidance, and Start still opens the default session. **Start** navigates to `/session`, which redirects via `resolveActiveTier` (comeback → Minimum; saved plan → its tier; otherwise Full). **Edit session** opens the builder prefilled with the saved plan.
- **Templates:** 8 prebuilt quick starts plus any custom templates (custom ones appear first). Tapping a card opens a preview sheet with the template name, `Tier · N exercises`, each move with `sets × reps`, and **Use today** (stores it as `todaySession`, recomputes its tier from fixed duration/estimate, shows toast "Session set for today."). Custom templates also show **Delete template**.
- **Exercise library:** heading shows the live count ("50 exercises.", "51 exercises." with a custom move), **+ New exercise** button, search input (matches name, muscle or equipment), muscle chips (`All muscles` + the 9 groups), equipment chips (`Any gear` + `none`, `bodyweight`, `dumbbell`, `barbell`, `kettlebell`, `cable`, `machine`; any-level filter applies with AND logic against muscle), and rows showing name, `Custom` badge for user moves, muscle pill, equipment pill and a `+` quick-add button. Tapping the row opens the detail sheet: name, `muscle · equipment`, Muscle / Equipment / Default prescription (`3 sets × 30s`) cards, and **Add to today's session**.
- **Quick add (`+`):** appends the exercise to `todaySession` with its default sets/reps, recomputes duration and tier, creates a "Custom session" when none exists, and toasts "Added {name}." Adding to a timer-mode plan converts it to a `sets` plan (the fixed timer duration is dropped and the tier is re-estimated).
- **+ New exercise sheet:** Name, Muscle select, Equipment select, Default sets (`1–8`, default 3), Default reps (default `8-12`), **Save exercise**. Saved with `isCustom: true` at the top of the library (and in `customExercises`), toast "Exercise saved."
- Search, filters and the custom/new-exercise sheets were verified at 320px, 390px, phone canvas and expanded desktop with no horizontal overflow.

### Seeded exercise library (`data/exercises.ts`)

`LibraryExercise` = `{ id, name, muscle, equipment, defaultSets, defaultReps, isCustom? }`. Muscle groups: `chest`, `back`, `legs`, `shoulders`, `arms`, `core`, `cardio`, `full body`, `mobility`. Equipment types: `none`, `dumbbell`, `barbell`, `machine`, `cable`, `kettlebell`, `bodyweight`. Plain, non-meme names only.

**Bodyweight (15):** Push-up · Incline push-up · Bodyweight squat · Reverse lunge · Glute bridge · Wall sit · Plank · Dead bug · Crunch · Superman hold · Mountain climber · Burpee · Jumping jack · Standing calf raise · Assisted pull-up

**Dumbbell (11):** Dumbbell bench press · Incline dumbbell press · Dumbbell row · Dumbbell shoulder press · Lateral raise · Dumbbell bicep curl · Hammer curl · Overhead tricep extension · Goblet squat · Dumbbell Romanian deadlift · Dumbbell lunge

**Barbell (5):** Barbell bench press · Barbell back squat · Barbell deadlift · Barbell row · Overhead press

**Cable (4):** Lat pulldown · Seated cable row · Face pull · Tricep rope pushdown

**Machine (4):** Leg press · Seated leg curl · Machine chest press · Stationary bike (cardio)

**Kettlebell (3):** Kettlebell swing · Kettlebell goblet squat · Farmer carry

**No gear / none (8):** Brisk walk · Easy jog · Jump rope (cardio) · Hip flexor stretch · Hamstring stretch · Cat-cow · Shoulder rolls · Thoracic twist (mobility)

Default prescriptions cover rep ranges (`8-12`), single values (`12`), per-side (`10/side`, `8/leg`), seconds (`30s`, `30s/side`) and timed cardio (`10 min`).

### Prebuilt templates

| Template | Mode | Tier | Duration | Moves |
| --- | --- | --- | --- | --- |
| 10-min walk | timer | Minimum | 10 min | Brisk walk 10 min · Shoulder rolls 30s |
| 10-min stretch | timer | Minimum | 10 min | Cat-cow 2 × 45s · Hip flexor stretch 2 × 30s/side · Hamstring stretch 2 × 30s/side · Thoracic twist 2 × 30s/side |
| 5-min home circuit | sets | Tiny | 5 min | Bodyweight squat 12 · Incline push-up 8 · Plank 30s · Jumping jack 30s (1 set each) |
| Gym: push day | sets | Full | ~21 min | Dumbbell bench press 3 × 8-12 · Dumbbell shoulder press 3 × 8-10 · Incline dumbbell press 2 × 10-12 · Lateral raise 3 × 12-15 · Tricep rope pushdown 3 × 12 |
| Gym: pull day | sets | Full | ~21 min | Lat pulldown 3 × 10-12 · Dumbbell row 3 × 10/side · Seated cable row 3 × 10-12 · Face pull 2 × 12-15 · Dumbbell bicep curl 3 × 10-12 |
| Gym: legs | sets | Full | ~23 min | Goblet squat 3 × 10-12 · Dumbbell Romanian deadlift 3 × 10-12 · Leg press 3 × 10-12 · Seated leg curl 3 × 10-12 · Standing calf raise 3 × 15 |
| Full body — 20 min | sets | Full | ~19 min | Bodyweight squat 3 × 12 · Push-up 3 × 8-12 · Dumbbell row 3 × 10/side · Glute bridge 2 × 12 · Plank 2 × 30s |
| Mobility reset | timer | Tiny | 6 min | Cat-cow 2 × 45s · Shoulder rolls 2 × 30s · Hip flexor stretch 2 × 30s/side |

(Durations shown are the estimates the app computes from sets; a template's `durationMin` is used as the fixed duration when present.)

### Session builder (`components/SessionBuilderSheet.tsx`)

- Opened from the **Home Today card pencil** (`aria-label="Edit today's session"`) or Train's **Edit session**. Header "Today's session" with an optional session name field (defaults to "Today's session", max 40 chars) and a close button.
- **Add exercise** switches the same sheet into picker mode ("Add exercises"): search across name/muscle/equipment, multi-select rows with lime checkmarks, `Done (N)` appends the picked moves with their default sets and reps (and returns to the builder).
- **Exercise rows:** drag handle (pointer/HTML5 drag reorder; also accessible **Move up** / **Move down** buttons), exercise name with `Muscle · Equipment` subline, remove button (`Remove {name}`), then set rows. Each set row shows `Set N` + small `reps` label, a 44px `−` stepper button, the editable reps text input, and a 44px `+` stepper button. The stepper (`stepReps`) moves both ends of a range together (`8-12 → 9-13 → 7-11`), single numbers by 1, `/side` and `/leg` suffixes preserved, seconds in 5s steps with a 5s floor (`30s → 35s`), and `min` values by 1 minute. Direct typing is still allowed.
- **+ Add set** repeats the last set's reps; **− Remove set** drops the last set (minimum 1). **Clear session exercises** empties the list (from the header trash button).
- **Footer:** live `Est. duration: N min` and `This counts as: Full | Minimum | Tiny`. Estimation adds actual minutes for `N min` sets, 1 minute per mobility set, and 1.5 minutes per other set, rounded with a 3-minute floor. Tier thresholds: **≤ 7 min → Tiny**, **≤ 12 min → Minimum**, **> 12 min → Full**.
- **Save as today's plan** (lime) requires at least one exercise; stores `todaySession` (items with `sets: [{ reps, done: false }]`, auto-assigned tier) and calls back so Home shows the toast "Saved as today's plan." and the builder closes.
- **Save as template** (secondary) requires at least one exercise; stores a `SavedTemplate` with `isCustom: true` in `customTemplates`, keeps the sheet open, and shows toast "Template saved." The new template shows first in Train → Templates and can be deleted from its preview.
- **Timer templates stay timer templates:** editing a session created from a timer template (10-min walk, 10-min stretch, Mobility reset) keeps `mode: 'timer'` and its fixed `durationMin` when saved as today's plan or as a template, and uses that fixed duration for the estimate/tier display. Set-based sessions (including the 5-min circuit and gym days) stay `sets`.

### Loggers & active-plan routing (`SetSessionLogger`, `TimerSessionLogger`, `SessionPage`)

- **Active-plan routing:** `resolveActiveTier(comebackPending, todaySession)` returns `'minimum'` while comeback is pending, otherwise `todaySession.tier` when a plan is saved, otherwise `'full'`. `/session` redirects to `/session/{tier}`; Home's **Start** button navigates to `/session/{activeTier}`.
- **Which screen opens:** inside `/session/:tier`, a custom logger is used only when `todaySession.tier === tier` and it has at least one item. `mode: 'timer'` opens `TimerSessionLogger`; `mode: 'sets'` (including Tiny circuits) opens `SetSessionLogger`. With no saved plan on that tier, or a mismatched tier (e.g. `/session/full` while the saved plan is Minimum), the legacy circular timer for that tier opens. During a pending comeback `/session/minimum` opens the legacy shortened Minimum timer unless the saved plan itself is a Minimum plan (e.g. saved 10-min walk), in which case its custom logger opens with the comeback banner copy. The saved plan is never deleted by a comeback.
- **Set logger (`SetSessionLogger`):**
  - Header card: 120px circular ring in lime showing `% sets completed` with `completed/total sets` under it, tier badge, session name, and a small `Elapsed: mm:ss` clock. A **Simple timer** pill in the top corner falls back to the legacy timer screen if someone prefers it.
  - Exercise cards: only the next active exercise starts expanded; other cards start collapsed as one line (`name`, muscle pill, `x/y sets checked`, chevron). The first open set row of the active exercise is highlighted. Each row has `Set N`, the prefilled editable reps input (tap to edit) and a check button (`Mark set N done` / `Mark set N incomplete`). Checking fills the row lime and toggles back off if re-tapped.
  - After each completed set an optional rest pill appears (`Rest 60s` + `Skip`). Tapping **Rest 60s** starts a deadline-based 60s countdown (`Rest: 00:59…`, **Skip rest**); the prompt can be dismissed at any time and is not required.
  - A fully checked exercise collapses to one line with a lime `Done` pill and `N/N sets checked`; tapping it re-expands. Completing an exercise moves the expansion/highlight to the next open exercise.
  - **Skip exercise** marks the current active exercise skipped (dimmed card, `Skipped` pill, **Restore** button) and removes its remaining open sets from the progress denominator, while sets already completed always stay counted. **Restore** returns it to the checklist expanded.
  - **Finish session** (lime, disabled until at least one set is done) and **Skip exercise** (secondary) live in a sticky action bar portaled into the shell host so it stays pinned to the bottom of the viewport or the 430px phone canvas and never covers the sidebar on expanded desktop; content gets bottom padding so the last card clears the bar. Finish computes `durationMin = max(1, round(elapsedSec / 60))` and records the exercises that had at least one completed set.
- **Timer fast lane (`TimerSessionLogger`):** used for timer-mode plans. Shows a tier badge (`{Tier} · counts the same`), session name, elapsed time, a big remaining-time ring, **Done** (always enabled — "No stopwatch police"), and **Start timer / Pause / Resume / Reset timer**. At `00:00` the ring shows `Time's up` / `LOCK IT IN` and Start disables. **Done** logs the plan's tier, all plan moves, and `durationMin = totalMin` when the timer reached zero, otherwise `min(totalMin, max(1, round(elapsedSec / 60)))`. The right-hand card lists today's moves so nothing is hidden.
- **One checkmark, same celebration:** both loggers call the existing `recordCheckIn` path and hand off to `CheckInCelebration` ("Checkmark secured. No cap.", mapped identity line, receipt, streak). Completing any tier — including Tiny circuits via sets or timer templates below 7 minutes — records exactly one checkmark, protects the streak, and a second visit to `/session` shows "Already showed up." The celebration continues to the Stage 8 post composer.
- **Home Today card is plan-aware:**
  - Default (no saved plan): `TODAY, 7:00 AM`, `10 minutes is enough.`, `Full 20 · Minimum 10 · Tiny 5`, `Today's pick: Starter circuit` with pencil, **Start**, **Tiny version**, **Not today**.
  - Saved plan: heading becomes `{estimated minutes} minutes is enough.`, subline "Your own plan is up today. Every tier counts the same.", `Today's pick: {name}` with pencil, and a meta line `{Tier} plan · N exercises · ~M min · set checklist | timer fast lane`. **Start** opens `/session/{tier}`; **Tiny version** still goes to `/session/tiny`.
  - Comeback pending: banner + `Comeback pick: Minimum 10 min` (or the saved Minimum plan's minutes when that is the saved plan) + **Start 10-min comeback**; a saved non-Minimum plan is left untouched and Home adds "Your saved {name} stays ready for your next regular day."

---

## Data model (persisted schema, stored under `showedup_state_v1b`, version 7)

```jsonc
{
  "state": {
    "desktopExpanded": false,
    "profile": {
      "id": "profile_…", "name": "Ace", "avatar": "🔒",
      "identityStatement": "Locked in",            // Stage 6 label (legacy labels still map at read time)
      "showUpTime": "07:00",
      "minimumSession": { "id": "starter-minimum", "name": "Starter circuit — Minimum", "tier": "minimum", "durationMin": 10, "exercises": [{ "name": "Bodyweight squats", "reps": "10 reps" }] },
      "roastMode": false,
      "startedOn": "2026-12-22",                   // set when onboarding finishes; preserved on edits
      "hypeUntil": "2026-12-31T07:00:00.000Z"      // optional: 48h post-break Hype override
    },
    "crew": {
      "id": "crew_…", "name": "Day Ones", "code": "SHOWUP-RK67", "weeklyGoal": 16,
      "members": [{ "id": "profile_…", "name": "Ace", "avatar": "🔒", "isSelf": true }, { "id": "sim-maya", "name": "Maya", "avatar": "🌿", "isSelf": false, "simulated": true }],
      "graceTokensTotal": 2, "graceTokensUsed": 1   // mirror of current-week graceUses
    },
    "checkIns": [
      { "id": "checkin_…", "date": "2026-12-29", "tier": "full", "durationMin": 17, "notes": "…", "photoName": "proof.png", "exercisesDone": ["Dumbbell bench press", "Dumbbell shoulder press"] },
      { "id": "rest_…", "date": "2026-12-28", "tier": "rest", "durationMin": 0 }
    ],
    "graceUses": [
      { "id": "grace_…", "memberId": "profile_…", "date": "2026-12-27", "weekKey": "2026-12-22", "usedAt": "2026-12-29T07:02:11.000Z" }
    ],
    "simulatedCheckIns": [
      { "id": "sim_sim-maya_2026-12-29", "memberId": "sim-maya", "date": "2026-12-29", "tier": "full", "time": "06:42" }
    ],
    "crewNudges": [
      { "id": "nudge_…", "fromMemberId": "profile_…", "toMemberId": "sim-sam", "date": "2026-12-29", "message": "Skill issue. Pull up.", "mode": "roast", "sentAt": "2026-12-29T08:00:00.000Z" }
    ],
    "notificationsEnabled": false,
      "notificationLog": [
      { "id": "notif_…", "kind": "show_up", "date": "2026-12-29", "title": "Showed Up — It's 7:00 AM.", "body": "…", "sentAt": "2026-12-29T07:00:05.000Z" }
    ],
    "customExercises": [
      { "id": "ex_…", "name": "Cable fly", "muscle": "chest", "equipment": "cable", "defaultSets": 3, "defaultReps": "12", "isCustom": true }
    ],
    "todaySession": {
      "id": "tpl-push", "name": "Gym: push day", "tier": "full", "mode": "sets",
      "items": [{ "exerciseId": "ex-db-bench", "sets": [{ "reps": "8-12", "done": false }, { "reps": "8-12", "done": false }, { "reps": "8-12", "done": false }] }]
      // timer templates also carry "durationMin": 10 and "mode": "timer"
    },
    "customTemplates": [
      { "id": "tpl_…", "name": "Morning strength", "tier": "minimum", "mode": "sets", "isCustom": true, "items": [{ "exerciseId": "ex-pushup", "sets": 3, "reps": "8-12" }] }
    ],
    "posts": [{ "id": "post_…", "authorId": "profile_…", "createdAt": 1798560000000, "sessionTitle": "Push day", "tier": "full", "durationMin": 21, "exercises": [{ "name": "Dumbbell bench press", "sets": 3, "reps": "8-12" }], "note": "Got it done.", "likes": ["sim-maya"], "visibility": "crew" }],
    "likedPosts": ["sim-post-maya-2026-12-29"],
    "streak": { "current": 2, "longest": 3, "graceTokensThisWeek": 1 }
  },
  "version": 7
}
```

- `profile === null` means onboarding has not been completed; every route except `/onboarding` redirects there.
- Dates are local calendar keys (`YYYY-MM-DD`), not UTC timestamps, so "today" flips at local midnight. `useTodayKey` re-checks at midnight, every 30s, and on focus/visibility change.
- `weekKey` is the Monday of the covered date's week (`weekKeyOf`), so a grace token spent on Monday for Sunday evening belongs to the new week's budget.
- `graceTokensUsed` on the crew and `graceTokensThisWeek` on the streak are recomputed summary mirrors; `graceUses` is the source of truth.
- `identityStatement` stores the Stage 6 default label (or a legacy Stage 0–5 label). Display code always runs it through `normalizeDefaultLabel` / `identityForDefault` / `formatDefaultHeader`, so old saves never show retired copy and never require a destructive migration.
- **Stage 7 fields:** `customExercises` (user-created library moves, custom first in the merged library), `todaySession` (the single active plan for today; `null` = use the legacy pre-decided plan) and `customTemplates` (user-saved templates shown before the 8 prebuilt ones). There is no date stamp on `todaySession` — it persists across reloads/days until replaced or cleared (Reset data clears it, along with `customExercises` and `customTemplates`).
- `devBotMood` (Stage 3) and `activeMemberId` (Stage 4) are session-only store state: intentionally left out of the persisted schema above via `partialize`, so they never appear in `localStorage`.
- **Migration:** when `showedup_state_v1b` is absent, the app copies the existing `showedup_state_v1` envelope to the new key, then Zustand migrates version 6 to 7. Check-ins, crew, grace use history, notifications, profile and session plans are retained; `posts` and `likedPosts` start empty. Reset data clears posts and likes too.
- **Stage 8 demo behavior:** simulated posts are generated from the same rolling simulated check-in schedule (about 60% of member-days), with deterministic seed-library sessions and demo notes. New crew-visible posts receive one or two delayed simulated likes (1–3 seconds) and show a Pixel Bot bubble. This is local demo behavior; likes and posts are not multiplayer.
- **Photo limitation:** selected images are stored as data URLs in localStorage, with a 1.5 MB file limit. They remain in this browser and are not uploaded.

---

## End-to-end demo script (one sitting, ~5 minutes)

1. **Fresh onboarding:** Open `http://localhost:5173` (use Profile → Reset data first if needed) → Step 1 pick **Slow burn** (auto-advances) → Step 2 drag or tap the clock hands, try an arrow key or a shortcut, then **Continue** → Step 3 pick **Walk + mobility** (auto-advances) → Step 4 **Let's cook.** → Home shows `Default: Slow burn` and the mapped identity line on the celebration later.
2. **Responsive shell:** At desktop width (`≥1024px`) note the default **430px phone canvas** → click **Expand to desktop** → confirm the 240px sidebar with **Home · Train · Crew · Feed** and 2-column layouts → reload and confirm the mode persists. Shrink below 1024px to confirm mobile still wins.
3. **Profile time edit:** Tap the avatar button in the Home header → **Daily time → Edit** → set a new time with the same clock picker → **Save time** → reload to confirm it persisted.
4. **Train tab:** Open **Train** → tap **Gym: push day** → review the preview → **Use today** → Home now shows `21 minutes is enough.`, "Your own plan is up today. Every tier counts the same." and `Full plan · 5 exercises · ~21 min · set checklist`.
5. **Set logger:** From Home tap **Start** → check off Set 1 (row turns lime, ring moves to 7%, next set highlighted, `Rest 60s` pill appears) → optionally start the rest timer and **Skip rest** → check remaining bench sets and watch the card collapse to `Done · 3/3 sets checked` and the shoulder press expand → press **Skip exercise** and **Restore** on an exercise → **Finish session** → celebration ("Checkmark secured. No cap.", mapped identity, 1 checkmark, streak +1) → **Back home** shows the checked-in state. Revisit `/session` to see "Already showed up."
6. **Builder:** From Home tap the pencil on the Today card → **Add exercise** → pick two moves → **Done (2)** → tweak reps with the `−` / `+` steppers, **+ Add set**, **− Remove set**, drag (or use arrows) to reorder, remove one → watch `Est. duration` and `This counts as:` update → **Save as template** (toast, stays open, template appears first in Train) → **Save as today's plan** → Home heading, subline and meta line update.
7. **Timer fast lane:** Train → **10-min walk** → **Use today** → Home **Start** → **Start timer** / **Pause** / **Resume** / **Reset timer** → **Done** → celebration with a Minimum check-in. (Do this on a fresh day/reset state since one checkmark per day is enforced.)
8. **Crew + Roast Mode + 48h Hype:** Open **Crew** → **Sim check-in** to advance a squadmate and watch the weekly goal bar rise → **Nudge** (supportive toast) → toggle **Roast Mode** on and nudge again (roast toast) → **Copy code**. Then in **Profile → Stage 4 demo helpers** click **Trigger 48h Hype** and nudge again on Crew to see Hype override Roast Mode.
9. **Recap & Share + Pixel Bot + Notifications:** From Home's Evidence Locker open **Recap** → confirm the 7-day grid + live crew total → **Share**. On **Home**, poke Pixel Bot (squish + poke line) and use **Profile → Force a Pixel Bot mood** to step through moods and back to **Auto (live)**. In **Profile → Browser notifications**, toggle on → **Send test**.
10. **Feed:** Finish a session → continue from the celebration → edit the title, add an optional note/photo, choose Crew or Only me, and Post. Crew posts appear at the top; simulated likes arrive after a short delay. Like/unlike a crew receipt, reload to confirm persistence, and use the feed filters. Choosing Only me keeps that post out of the feed.

---

## Why these choices?

- **Consistency:** Beginners quit when the bar feels too heavy or a single miss wipes out their progress. Pre-decided sessions remove decision fatigue, equal-weight `Full / Minimum / Tiny` tiers make starting effortless, 2 weekly grace tokens + valid rest days kill the all-or-nothing cliff, and the `never miss twice` comeback flow turns a slip into a soft landing instead of a quit.
- **Fun:** Fitness tracking usually feels like a spreadsheet. A 16×16 crisp inline-SVG **Pixel Bot** with 9 reactive moods, micro-animations, rotating bubbles and poke squish gives immediate emotional feedback with zero image assets and zero performance bloat.
- **Friends:** Public leaderboards intimidate beginners; a tiny crew of 3–5 witnesses creates gentle accountability without comparison. One shared weekly progress bar + crew-funded grace tokens ("Your crew covered you") make friends a safety net rather than competition.
- **Voice with guardrails:** Onboarding and settings are deliberately calm and flat ("Set your default.", "What counts on a bad day?") so nobody feels talked down to while making a decision; the personality shows up where it encourages — Pixel Bot, Crew, notifications and (Stage 8) the feed. Hard guardrails keep Roast Mode opt-in, crew-only, and free of body/weight insults, medical claims or cringe slang.

---

## Stage roadmap

- [x] **Stage 0** — Scaffold + design system + responsive shell
- [x] **Stage 1** — Core loop (onboarding, Home, session/check-in, celebration, streak, Not today, persistence)
- [x] **Stage 2** — Consistency layer + Recap (grace tokens, never miss twice, rest-day math, 7-day grid, share)
- [x] **Stage 3** — Pixel Bot (16×16 SVG renderer, 9 moods, mood engine, bubbles, chip labels, animations, poke)
- [x] **Stage 4** — Crew + Roast Mode (simulated members, nudge, grace spend, weekly goal, invite, Roast Mode, 48h Hype)
- [x] **Stage 5** — Notifications + polish (manifest, a11y, loading/empty states, README)
- [x] **Stage 6** — Copy reset + analog/digital clock picker (calm onboarding, default modes → identity, reusable `ClockPicker`, legacy label mapping)
- [x] **Stage 7** — Train tab + library + session builder + loggers (50 exercises, 8 templates, builder, set checklist & timer fast lane, Home plan-aware Today card)
- [x] **Stage 8** — Post composer + Crew feed (posts, likes, simulated crew posts/likes, bot like bubble, `showedup_state_v1b` migration)
