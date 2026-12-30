import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BotMood } from '../lib/botMoods';
import { getComebackStatus, resolveStartedOn } from '../lib/comeback';
import {
  buildCrew,
  generateSimulatedWindow,
  normalizeCrewCode,
  simulateNextTodayCheckIn,
} from '../lib/crew';
import { makeId, todayKey } from '../lib/date';
import { checkGraceSpend, graceDatesFor, graceUsedCount, weekKeyOf } from '../lib/grace';
import {
  effectiveNudgeMode,
  HYPE_WINDOW_MS,
  pickNudgeLine,
} from '../lib/roastCopy';
import {
  estimateDurationMin,
  findExercise,
  mergeExercises,
  tierFromDuration,
} from '../data/exercises';
import { checkInsByDate, computeStreak, countEvidence, EMPTY_STREAK } from '../lib/streak';
import type {
  CheckIn,
  Crew,
  CrewNudge,
  EquipmentType,
  GraceUse,
  LibraryExercise,
  MuscleGroup,
  NotificationKind,
  NotificationLogEntry,
  Profile,
  Post,
  SavedTemplate,
  SessionTemplate,
  SimulatedCheckIn,
  StreakState,
  TodaySession,
  WorkoutTier,
} from '../lib/types';

/**
 * Single localStorage key for all Showed Up state.
 * Stage 0–6 history preserved. Stage 7 adds `customExercises`, `todaySession`,
 * and `customTemplates` (version 6).
 */
export const STORAGE_KEY = 'showedup_state_v1b';
const STORAGE_VERSION = 7;

// Carry the complete Stage 7 envelope forward once. Zustand then runs the normal
// version migration on the copied payload, preserving check-ins, crew and streaks.
if (typeof localStorage !== 'undefined' && !localStorage.getItem(STORAGE_KEY)) {
  const previous = localStorage.getItem('showedup_state_v1');
  if (previous) localStorage.setItem(STORAGE_KEY, previous);
}

export type CompleteOnboardingInput = {
  name: string;
  avatar: string;
  identityStatement: string;
  showUpTime: string;
  minimumSession: SessionTemplate;
  crewName: string;
};

export type RecordCheckInInput = {
  tier: WorkoutTier;
  date: string;
  durationMin: number;
  notes?: string;
  photoName?: string;
  exercisesDone?: string[];
};

export type SpendGraceResult =
  | { ok: true; use: GraceUse }
  | {
      ok: false;
      reason:
        | 'no-crew'
        | 'no-member'
        | 'no-tokens'
        | 'not-eligible'
        | 'already-covered'
        | 'already-checked-in';
    };

export type NudgeResult = {
  nudge: CrewNudge;
  headline: string;
  body: string;
};

type PersistedAppState = {
  desktopExpanded: boolean;
  profile: Profile | null;
  crew: Crew | null;
  checkIns: CheckIn[];
  graceUses: GraceUse[];
  simulatedCheckIns: SimulatedCheckIn[];
  crewNudges: CrewNudge[];
  notificationsEnabled: boolean;
  notificationLog: NotificationLogEntry[];
  customExercises: LibraryExercise[];
  todaySession: TodaySession | null;
  customTemplates: SavedTemplate[];
  posts: Post[];
  likedPosts: string[];
  streak: StreakState;
};

type AppState = PersistedAppState & {
  likeBubblePending: boolean;
  /** Stage 3 dev-only Pixel Bot mood override. Session-only: never persisted. */
  devBotMood: BotMood | null;
  /** Stage 4 dev-only "Switch profile" member preview ID. Session-only: never persisted. */
  activeMemberId: string | null;
  setDesktopExpanded: (expanded: boolean) => void;
  setDevBotMood: (mood: BotMood | null) => void;
  setActiveMemberId: (memberId: string | null) => void;
  toggleDesktopExpanded: () => void;
  completeOnboarding: (input: CompleteOnboardingInput) => void;
  /** Workout check-in for the day. Replaces a same-day rest entry; null if already checked in. */
  recordCheckIn: (input: RecordCheckInInput) => CheckIn | null;
  /** Logs a rest day. Keeps an existing entry untouched; returns null if one exists. */
  logRest: (date?: string) => CheckIn | null;
  /** Spends one of the crew's weekly grace tokens to cover a missed day for a member. */
  spendGraceToken: (memberId: string, date: string) => SpendGraceResult;
  /** Stage 4: opt-in Roast Mode toggle (crew nudge copy only, never bot core tone). */
  setRoastMode: (enabled: boolean) => void;
  /** Stage 6: update daily show-up time from the reusable ClockPicker (e.g. Profile). */
  setShowUpTime: (showUpTime: string) => void;
  /** Stage 4: dev/test helper to activate or clear the 48h post-break Hype window. */
  setHypeWindowHours: (hours: number) => void;
  /** Stage 4: create a fresh crew with a new invite code and simulated squadmates. */
  createCrew: (name: string, weeklyGoal?: number) => Crew | null;
  /** Stage 4: simulate joining a crew by invite code (local demo squad). */
  joinCrewByCode: (code: string, name?: string) => Crew | null;
  /** Stage 4: leave the current crew (keeps your profile & personal check-ins). */
  leaveCrew: () => void;
  /** Stage 4: populate deterministic simulated entries for the rolling 7-day window. */
  ensureSimulatedCrew: (today?: string) => void;
  /** Stage 4: immediately check in the next lagging simulated member today (demo button). */
  simulateNextMemberCheckIn: (today?: string) => SimulatedCheckIn | null;
  /** Stage 4: send a crew nudge using the active copy mode (supportive / roast / hype). */
  sendCrewNudge: (toMemberId: string, today?: string) => NudgeResult | null;
  /** Stage 5: toggle while-app-open browser notifications. */
  setNotificationsEnabled: (enabled: boolean) => void;
  /** Stage 5: log a fired notification for daily cap / quiet-hours enforcement. */
  recordNotification: (
    entry: { kind: NotificationKind; title: string; body: string },
    date: string,
  ) => void;
  /** Stage 7: add a custom exercise to the top of the library. */
  addCustomExercise: (input: {
    name: string;
    muscle: MuscleGroup;
    equipment: EquipmentType;
    defaultSets?: number;
    defaultReps?: string;
  }) => LibraryExercise;
  /** Stage 7: set or clear the active built session for today. */
  setTodaySession: (session: TodaySession | null) => void;
  /** Stage 7: quickly append an exercise from the library to today's session. */
  addExerciseToTodaySession: (exerciseId: string) => void;
  /** Stage 7: save a custom session template. */
  saveTemplate: (template: Omit<SavedTemplate, 'id' | 'isCustom'>) => SavedTemplate;
  /** Stage 7: delete a user-created template. */
  deleteTemplate: (templateId: string) => void;
  createPost: (post: Omit<Post, 'id' | 'createdAt' | 'likes' | 'authorId'>) => Post;
  togglePostLike: (postId: string) => void;
  addSimulatedPost: (post: Post) => void;
  addSimulatedLikes: (postId: string, memberIds: string[]) => void;
  consumeLikeBubble: () => void;
  ensureSimulatedPosts: () => void;
  refreshStreak: () => void;
  resetAppData: () => void;
};

/** Recompute the persisted streak summary + weekly grace budget from raw data. */
function deriveSummary(args: {
  crew: Crew | null;
  checkIns: CheckIn[];
  graceUses: GraceUse[];
  today: string;
}): { streak: StreakState; crew: Crew | null } {
  const { crew, checkIns, graceUses, today } = args;
  const selfId = crew?.members.find((member) => member.isSelf)?.id;
  const used = graceUsedCount(graceUses, today);
  const streak = computeStreak(checkIns, today, {
    graceDates: graceDatesFor(graceUses, selfId),
    graceTokensThisWeek: used,
  });
  return {
    streak,
    crew: crew ? { ...crew, graceTokensUsed: used } : null,
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      desktopExpanded: false,
      profile: null,
      crew: null,
      checkIns: [],
      graceUses: [],
      simulatedCheckIns: [],
      crewNudges: [],
      notificationsEnabled: false,
      notificationLog: [],
      customExercises: [],
      todaySession: null,
      customTemplates: [],
      posts: [],
      likedPosts: [],
      likeBubblePending: false,
      streak: EMPTY_STREAK,
      devBotMood: null,
      activeMemberId: null,

      setDesktopExpanded: (desktopExpanded) => set({ desktopExpanded }),
      setDevBotMood: (devBotMood) => set({ devBotMood }),
      setActiveMemberId: (activeMemberId) => set({ activeMemberId }),
      toggleDesktopExpanded: () => set((state) => ({ desktopExpanded: !state.desktopExpanded })),

      completeOnboarding: (input) => {
        const state = get();
        const cleanName = input.name.trim().slice(0, 24) || 'Ace';
        const cleanCrewName = input.crewName.trim().slice(0, 28) || 'Day Ones';
        const existingProfile = state.profile;
        const today = todayKey();

        const profile: Profile = {
          id: existingProfile?.id ?? makeId('profile'),
          name: cleanName,
          avatar: input.avatar,
          identityStatement: input.identityStatement,
          showUpTime: input.showUpTime,
          minimumSession: input.minimumSession,
          roastMode: existingProfile?.roastMode ?? false,
          startedOn: existingProfile
            ? resolveStartedOn(existingProfile.startedOn, state.checkIns, today)
            : today,
          ...(existingProfile?.hypeUntil ? { hypeUntil: existingProfile.hypeUntil } : {}),
        };

        let crew: Crew;
        let nextSimulated = state.simulatedCheckIns;
        if (state.crew) {
          crew = {
            ...state.crew,
            name: cleanCrewName,
            members: state.crew.members.map((member) =>
              member.isSelf
                ? { ...member, id: profile.id, name: profile.name, avatar: profile.avatar }
                : member,
            ),
          };
          nextSimulated = generateSimulatedWindow(crew, today, state.simulatedCheckIns);
        } else {
          crew = buildCrew(cleanCrewName, profile);
          nextSimulated = generateSimulatedWindow(crew, today, []);
        }

        const nextCheckIns = existingProfile ? state.checkIns : [];
        const nextGraceUses = existingProfile ? state.graceUses : [];
        const nextNudges = existingProfile ? state.crewNudges : [];
        const summary = deriveSummary({
          crew,
          checkIns: nextCheckIns,
          graceUses: nextGraceUses,
          today,
        });

        set({
          profile,
          crew: summary.crew,
          checkIns: nextCheckIns,
          graceUses: nextGraceUses,
          simulatedCheckIns: nextSimulated,
          crewNudges: nextNudges,
          streak: summary.streak,
        });
      },

      recordCheckIn: (input) => {
        const state = get();
        const byDate = checkInsByDate(state.checkIns);
        const existing = byDate.get(input.date);
        if (existing && existing.tier !== 'rest') return null;

        const today = todayKey();
        const selfId = state.crew?.members.find((m) => m.isSelf)?.id;
        // Check break length before adding today's workout check-in.
        const priorComeback = getComebackStatus({
          checkIns: state.checkIns,
          graceUses: state.graceUses,
          selfMemberId: selfId,
          startedOn: resolveStartedOn(state.profile?.startedOn, state.checkIns, today),
          today: input.date,
        });

        const notes = input.notes?.trim().slice(0, 240);
        const checkIn: CheckIn = {
          id: makeId('checkin'),
          date: input.date,
          tier: input.tier,
          durationMin: input.durationMin,
          ...(notes ? { notes } : {}),
          ...(input.photoName ? { photoName: input.photoName.slice(0, 120) } : {}),
          ...(input.exercisesDone ? { exercisesDone: input.exercisesDone } : {}),
        };

        const withoutToday = state.checkIns.filter((item) => item.date !== input.date);
        const nextCheckIns = [...withoutToday, checkIn];
        const summary = deriveSummary({
          crew: state.crew,
          checkIns: nextCheckIns,
          graceUses: state.graceUses,
          today,
        });

        // Auto-switch crew nudge copy to Hype for 48h after returning from a 3+ day break.
        let nextProfile = state.profile;
        if (nextProfile && priorComeback.consecutiveMisses >= 3) {
          nextProfile = {
            ...nextProfile,
            hypeUntil: new Date(Date.now() + HYPE_WINDOW_MS).toISOString(),
          };
        }

        set({
          profile: nextProfile,
          checkIns: nextCheckIns,
          streak: summary.streak,
          crew: summary.crew,
        });
        return checkIn;
      },

      logRest: (date) => {
        const state = get();
        const targetDate = date ?? todayKey();
        const existing = checkInsByDate(state.checkIns).get(targetDate);
        if (existing) return null;

        const rest: CheckIn = {
          id: makeId('rest'),
          date: targetDate,
          tier: 'rest',
          durationMin: 0,
        };
        const nextCheckIns = [...state.checkIns, rest];
        const summary = deriveSummary({
          crew: state.crew,
          checkIns: nextCheckIns,
          graceUses: state.graceUses,
          today: todayKey(),
        });
        set({ checkIns: nextCheckIns, streak: summary.streak, crew: summary.crew });
        return rest;
      },

      spendGraceToken: (memberId, date) => {
        const state = get();
        const { crew, profile, checkIns, graceUses, simulatedCheckIns } = state;
        if (!crew) return { ok: false, reason: 'no-crew' };
        const member = crew.members.find((item) => item.id === memberId);
        if (!member) return { ok: false, reason: 'no-member' };

        const today = todayKey();
        const startedOn = resolveStartedOn(profile?.startedOn, checkIns, today);
        const error = checkGraceSpend({
          crew,
          member,
          date,
          today,
          checkIns,
          graceUses,
          startedOn,
          simulatedCheckIns,
        });
        if (error) return { ok: false, reason: error };

        const use: GraceUse = {
          id: makeId('grace'),
          memberId,
          date,
          weekKey: weekKeyOf(today),
          usedAt: new Date().toISOString(),
        };
        const nextGraceUses = [...graceUses, use];
        const summary = deriveSummary({ crew, checkIns, graceUses: nextGraceUses, today });
        set({ graceUses: nextGraceUses, streak: summary.streak, crew: summary.crew });
        return { ok: true, use };
      },

      setRoastMode: (enabled) => {
        const state = get();
        if (!state.profile) return;
        set({ profile: { ...state.profile, roastMode: enabled } });
      },

      setShowUpTime: (showUpTime) => {
        const state = get();
        if (!state.profile) return;
        set({ profile: { ...state.profile, showUpTime } });
      },

      setHypeWindowHours: (hours) => {
        const state = get();
        if (!state.profile) return;
        const hypeUntil =
          hours > 0 ? new Date(Date.now() + hours * 60 * 60 * 1000).toISOString() : undefined;
        set({ profile: { ...state.profile, hypeUntil } });
      },

      createCrew: (name, weeklyGoal) => {
        const state = get();
        if (!state.profile) return null;
        const today = todayKey();
        const crew = buildCrew(name, state.profile, { weeklyGoal });
        const simulatedCheckIns = generateSimulatedWindow(crew, today, []);
        const summary = deriveSummary({
          crew,
          checkIns: state.checkIns,
          graceUses: [],
          today,
        });
        set({
          crew: summary.crew,
          graceUses: [],
          simulatedCheckIns,
          crewNudges: [],
          streak: summary.streak,
          activeMemberId: null,
        });
        return summary.crew;
      },

      joinCrewByCode: (code, name) => {
        const state = get();
        if (!state.profile) return null;
        const cleanCode = normalizeCrewCode(code);
        if (cleanCode.length < 4) return null;
        const today = todayKey();
        const crewName = name?.trim() || `Crew ${cleanCode.slice(-4)}`;
        const crew = buildCrew(crewName, state.profile, { code: cleanCode });
        const simulatedCheckIns = generateSimulatedWindow(crew, today, []);
        const summary = deriveSummary({
          crew,
          checkIns: state.checkIns,
          graceUses: [],
          today,
        });
        set({
          crew: summary.crew,
          graceUses: [],
          simulatedCheckIns,
          crewNudges: [],
          streak: summary.streak,
          activeMemberId: null,
        });
        return summary.crew;
      },

      leaveCrew: () => {
        const state = get();
        const summary = deriveSummary({
          crew: null,
          checkIns: state.checkIns,
          graceUses: [],
          today: todayKey(),
        });
        set({
          crew: null,
          graceUses: [],
          simulatedCheckIns: [],
          crewNudges: [],
          streak: summary.streak,
          activeMemberId: null,
        });
      },

      ensureSimulatedCrew: (todayArg) => {
        const state = get();
        if (!state.crew) return;
        const today = todayArg ?? todayKey();
        const next = generateSimulatedWindow(state.crew, today, state.simulatedCheckIns);
        if (next !== state.simulatedCheckIns) {
          set({ simulatedCheckIns: next });
        }
      },

      simulateNextMemberCheckIn: (todayArg) => {
        const state = get();
        if (!state.crew) return null;
        const today = todayArg ?? todayKey();
        const entry = simulateNextTodayCheckIn(state.crew, today, state.simulatedCheckIns);
        if (!entry) return null;
        set({ simulatedCheckIns: [...state.simulatedCheckIns, entry] });
        return entry;
      },

      sendCrewNudge: (toMemberId, todayArg) => {
        const state = get();
        const { crew, profile, crewNudges, activeMemberId } = state;
        if (!crew || !profile) return null;
        const target = crew.members.find((m) => m.id === toMemberId);
        if (!target) return null;

        const today = todayArg ?? todayKey();
        const mode = effectiveNudgeMode(profile.roastMode, profile.hypeUntil);
        const sameModeCount = crewNudges.filter((n) => n.mode === mode).length;
        const { headline, body } = pickNudgeLine({
          mode,
          targetName: target.name,
          showUpTime: profile.showUpTime,
          index: sameModeCount,
        });

        const nudge: CrewNudge = {
          id: makeId('nudge'),
          fromMemberId: activeMemberId ?? profile.id,
          toMemberId: target.id,
          date: today,
          message: body,
          mode,
          sentAt: new Date().toISOString(),
        };

        // Keep last 20 nudges so localStorage stays compact.
        set({ crewNudges: [nudge, ...crewNudges].slice(0, 20) });
        return { nudge, headline, body };
      },

      setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),

      recordNotification: (entry, date) => {
        const state = get();
        const record: NotificationLogEntry = {
          id: makeId('notif'),
          kind: entry.kind,
          date,
          title: entry.title,
          body: entry.body,
          sentAt: new Date().toISOString(),
        };
        set({ notificationLog: [record, ...state.notificationLog].slice(0, 30) });
      },

      addCustomExercise: (input) => {
        const state = get();
        const exercise: LibraryExercise = {
          id: makeId('ex'),
          name: input.name.trim().slice(0, 48) || 'Custom exercise',
          muscle: input.muscle,
          equipment: input.equipment,
          defaultSets: Math.max(1, Math.min(8, input.defaultSets ?? 3)),
          defaultReps: input.defaultReps?.trim().slice(0, 16) || '8-12',
          isCustom: true,
        };
        set({ customExercises: [exercise, ...state.customExercises] });
        return exercise;
      },

      setTodaySession: (todaySession) => set({ todaySession }),

      addExerciseToTodaySession: (exerciseId) => {
        const state = get();
        const all = mergeExercises(state.customExercises);
        const ex = findExercise(all, exerciseId);
        if (!ex) return;
        const newItem = {
          exerciseId: ex.id,
          sets: Array.from({ length: ex.defaultSets }, () => ({
            reps: ex.defaultReps,
            done: false,
          })),
        };
        const current = state.todaySession;
        const nextItems = current ? [...current.items, newItem] : [newItem];
        const est = estimateDurationMin(nextItems, all);
        const nextSession: TodaySession = {
          id: current?.id ?? makeId('session'),
          name: current?.name || 'Custom session',
          tier: tierFromDuration(est),
          items: nextItems,
          mode: 'sets',
        };
        set({ todaySession: nextSession });
      },

      saveTemplate: (input) => {
        const state = get();
        const template: SavedTemplate = {
          ...input,
          id: makeId('tpl'),
          name: input.name.trim().slice(0, 40) || 'Saved session',
          isCustom: true,
        };
        set({ customTemplates: [template, ...state.customTemplates] });
        return template;
      },

      deleteTemplate: (templateId) => {
        const state = get();
        set({
          customTemplates: state.customTemplates.filter((tpl) => tpl.id !== templateId),
        });
      },

      createPost: (input) => {
        const state = get();
        const post: Post = {
          ...input,
          id: makeId('post'),
          authorId: state.profile?.id ?? 'self',
          createdAt: Date.now(),
          likes: [],
        };
        set({ posts: [post, ...state.posts] });
        return post;
      },

      togglePostLike: (postId) => {
        const state = get();
        const wasLiked = state.likedPosts.includes(postId);
        set({
          likedPosts: wasLiked
            ? state.likedPosts.filter((id) => id !== postId)
            : [...state.likedPosts, postId],
          posts: state.posts.map((post) =>
            post.id !== postId
              ? post
              : { ...post, likes: wasLiked
                  ? post.likes.filter((id) => id !== state.profile?.id)
                  : [...post.likes, state.profile?.id ?? 'self'] },
          ),
        });
      },

      addSimulatedPost: (post) => {
        const state = get();
        if (state.posts.some((item) => item.id === post.id)) return;
        set({ posts: [...state.posts, post] });
      },

      addSimulatedLikes: (postId, memberIds) => {
        const state = get();
        const post = state.posts.find((item) => item.id === postId);
        if (!post || post.authorId !== state.profile?.id) return;
        const fresh = memberIds.filter((id) => !post.likes.includes(id));
        if (!fresh.length) return;
        set({
          posts: state.posts.map((item) => item.id === postId
            ? { ...item, likes: [...item.likes, ...fresh] } : item),
          likeBubblePending: true,
        });
      },

      consumeLikeBubble: () => set({ likeBubblePending: false }),

      ensureSimulatedPosts: () => {
        const state = get();
        if (!state.crew) return;
        const members = state.crew.members.filter((member) => !member.isSelf);
        const examples = [
          { title: '10-min walk', duration: 10, exercises: [{ name: 'Walk', sets: 1, reps: '10 min' }], note: 'quick 10-min walk before work' },
          { title: 'Mobility reset', duration: 6, exercises: [{ name: 'Cat-cow', sets: 2, reps: '45s' }, { name: 'Hip flexor stretch', sets: 2, reps: '30s/side' }], note: 'got a little movement in' },
          { title: 'Full body — 20 min', duration: 19, exercises: [{ name: 'Bodyweight squat', sets: 3, reps: '12' }, { name: 'Push-up', sets: 3, reps: '8-12' }], note: 'short full body session done' },
        ];
        const existing = new Set(state.posts.map((post) => post.id));
        const generated: Post[] = state.simulatedCheckIns.flatMap((checkin) => {
          const member = members.find((item) => item.id === checkin.memberId);
          if (!member) return [];
          const id = `sim-post-${checkin.memberId}-${checkin.date}`;
          if (existing.has(id)) return [];
          const hash = [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
          const example = examples[hash % examples.length];
          return [{ id, authorId: member.id, createdAt: new Date(`${checkin.date}T12:00:00`).getTime() + hash % 7200000,
            sessionTitle: example.title, tier: hash % 4 === 0 ? 'tiny' : hash % 3 === 0 ? 'minimum' : 'full',
            durationMin: example.duration, exercises: example.exercises, note: example.note,
            likes: members.filter((other) => other.id !== member.id && (hash + other.id.length) % 3 === 0).map((other) => other.id), visibility: 'crew' }];
        });
        if (generated.length) set({ posts: [...state.posts, ...generated] });
      },

      refreshStreak: () => {
        const state = get();
        const next = deriveSummary({
          crew: state.crew,
          checkIns: state.checkIns,
          graceUses: state.graceUses,
          today: todayKey(),
        });
        const prev = state.streak;
        const streakChanged =
          prev.current !== next.streak.current ||
          prev.longest !== next.streak.longest ||
          prev.graceTokensThisWeek !== next.streak.graceTokensThisWeek;
        const crewChanged =
          next.crew !== null &&
          state.crew !== null &&
          state.crew.graceTokensUsed !== next.crew.graceTokensUsed;
        if (streakChanged || crewChanged) {
          set({
            ...(streakChanged ? { streak: next.streak } : {}),
            ...(crewChanged ? { crew: next.crew } : {}),
          });
        }
      },

      resetAppData: () =>
        set({
          profile: null,
          crew: null,
          checkIns: [],
          graceUses: [],
          simulatedCheckIns: [],
          crewNudges: [],
          notificationsEnabled: false,
          notificationLog: [],
          customExercises: [],
          todaySession: null,
          customTemplates: [],
          posts: [],
          likedPosts: [],
          streak: EMPTY_STREAK,
          devBotMood: null,
          activeMemberId: null,
        }),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      partialize: (state): PersistedAppState => ({
        desktopExpanded: state.desktopExpanded,
        profile: state.profile,
        crew: state.crew,
        checkIns: state.checkIns,
        graceUses: state.graceUses,
        simulatedCheckIns: state.simulatedCheckIns,
        crewNudges: state.crewNudges,
        notificationsEnabled: state.notificationsEnabled,
        notificationLog: state.notificationLog,
        customExercises: state.customExercises,
        todaySession: state.todaySession,
        customTemplates: state.customTemplates,
        posts: state.posts,
        likedPosts: state.likedPosts,
        streak: state.streak,
      }),
      migrate: (persistedState) => {
        const raw = (persistedState ?? {}) as Partial<PersistedAppState>;
        const today = todayKey();
        const checkIns = Array.isArray(raw.checkIns) ? raw.checkIns : [];
        const graceUses = Array.isArray(raw.graceUses) ? raw.graceUses : [];
        const simulatedCheckIns = Array.isArray(raw.simulatedCheckIns)
          ? raw.simulatedCheckIns
          : [];
        const crewNudges = Array.isArray(raw.crewNudges) ? raw.crewNudges : [];
        const notificationLog = Array.isArray(raw.notificationLog) ? raw.notificationLog : [];
        const customExercises = Array.isArray(raw.customExercises) ? raw.customExercises : [];
        const customTemplates = Array.isArray(raw.customTemplates) ? raw.customTemplates : [];
        let profile = raw.profile ?? null;
        if (profile && !profile.startedOn) {
          profile = { ...profile, startedOn: resolveStartedOn(undefined, checkIns, today) };
        }
        const crew = raw.crew ?? null;
        const summary = deriveSummary({ crew, checkIns, graceUses, today });
        return {
          desktopExpanded: raw.desktopExpanded ?? false,
          profile,
          crew: profile ? summary.crew : null,
          checkIns,
          graceUses,
          simulatedCheckIns: profile && crew
            ? generateSimulatedWindow(crew, today, simulatedCheckIns)
            : [],
          crewNudges,
          notificationsEnabled: Boolean(raw.notificationsEnabled),
          notificationLog,
          customExercises,
          todaySession: raw.todaySession ?? null,
          customTemplates,
          posts: Array.isArray((raw as Partial<PersistedAppState>).posts) ? (raw as any).posts : [],
          likedPosts: Array.isArray((raw as any).likedPosts) ? (raw as any).likedPosts : [],
          likeBubblePending: false,
          streak: profile ? summary.streak : EMPTY_STREAK,
        };
      },
    },
  ),
);

export type LiveStatsOptions = {
  graceUses?: GraceUse[];
  selfMemberId?: string;
};

/** Convenience selector data for pages. */
export function getLiveStats(
  checkIns: CheckIn[],
  today: string,
  options: LiveStatsOptions = {},
) {
  const graceUses = options.graceUses ?? [];
  return {
    streak: computeStreak(checkIns, today, {
      graceDates: graceDatesFor(graceUses, options.selfMemberId),
      graceTokensThisWeek: graceUsedCount(graceUses, today),
    }),
    evidenceCount: countEvidence(checkIns),
    todayCheckIn: checkInsByDate(checkIns).get(today),
  };
}
