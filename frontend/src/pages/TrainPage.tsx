import { useMemo, useRef, useState } from 'react';
import {
  Dumbbell,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet } from '../components/BottomSheet';
import { ScreenHeader } from '../components/ScreenHeader';
import { SessionBuilderSheet } from '../components/SessionBuilderSheet';
import { Toast, type ToastData } from '../components/Toast';
import {
  EQUIPMENT_TYPES,
  estimateDurationMin,
  findExercise,
  mergeExercises,
  MUSCLE_GROUPS,
  PREBUILT_TEMPLATES,
  templateToTodaySession,
} from '../data/exercises';
import { useShellLayout } from '../hooks/useShellLayout';
import {
  TIER_LABEL,
  type EquipmentType,
  type LibraryExercise,
  type MuscleGroup,
  type SavedTemplate,
} from '../lib/types';
import { useAppStore } from '../store/appStore';

export function TrainPage() {
  const isExpanded = useShellLayout() === 'expanded';
  const navigate = useNavigate();

  const todaySession = useAppStore((state) => state.todaySession);
  const customExercises = useAppStore((state) => state.customExercises);
  const customTemplates = useAppStore((state) => state.customTemplates);
  const setTodaySession = useAppStore((state) => state.setTodaySession);
  const addExerciseToTodaySession = useAppStore((state) => state.addExerciseToTodaySession);
  const addCustomExercise = useAppStore((state) => state.addCustomExercise);
  const deleteTemplate = useAppStore((state) => state.deleteTemplate);

  const allExercises = useMemo(() => mergeExercises(customExercises), [customExercises]);
  const allTemplates = useMemo(
    () => [...customTemplates, ...PREBUILT_TEMPLATES],
    [customTemplates],
  );

  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'all'>('all');
  const [equipFilter, setEquipFilter] = useState<EquipmentType | 'all'>('all');

  const [builderOpen, setBuilderOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<SavedTemplate | null>(null);
  const [detailExercise, setDetailExercise] = useState<LibraryExercise | null>(null);
  const [newExOpen, setNewExOpen] = useState(false);

  const [newExName, setNewExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState<MuscleGroup>('chest');
  const [newExEquip, setNewExEquip] = useState<EquipmentType>('bodyweight');
  const [newExSets, setNewExSets] = useState(3);
  const [newExReps, setNewExReps] = useState('8-12');

  const [toast, setToast] = useState<ToastData | null>(null);
  const toastIdRef = useRef(0);

  const showToast = (title: string, body?: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, title, body });
  };

  const filteredExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (muscleFilter !== 'all' && ex.muscle !== muscleFilter) return false;
      if (equipFilter !== 'all' && ex.equipment !== equipFilter) return false;
      if (
        q &&
        !ex.name.toLowerCase().includes(q) &&
        !ex.muscle.toLowerCase().includes(q) &&
        !ex.equipment.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allExercises, query, muscleFilter, equipFilter]);

  const currentEstMin = todaySession
    ? estimateDurationMin(todaySession.items, allExercises, todaySession.durationMin)
    : 0;
  const currentSetCount = todaySession
    ? todaySession.items.reduce((sum, item) => sum + item.sets.length, 0)
    : 0;

  const handleUseTemplate = (tpl: SavedTemplate) => {
    const built = templateToTodaySession(tpl, allExercises);
    setTodaySession(built);
    setPreviewTemplate(null);
    showToast('Session set for today.', `${built.name} · ${TIER_LABEL[built.tier]}`);
  };

  const handleQuickAdd = (ex: LibraryExercise) => {
    addExerciseToTodaySession(ex.id);
    showToast(`Added ${ex.name}.`, "Updated today's session.");
  };

  const handleCreateExercise = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newExName.trim()) return;
    const created = addCustomExercise({
      name: newExName,
      muscle: newExMuscle,
      equipment: newExEquip,
      defaultSets: newExSets,
      defaultReps: newExReps,
    });
    setNewExName('');
    setNewExOpen(false);
    showToast('Exercise saved.', `${created.name} added to the top of your library.`);
  };

  return (
    <div>
      <ScreenHeader
        eyebrow="Optional depth"
        title="Train"
        subtitle="Build a session, swap a template, or browse the library. Home’s one-tap checkmark still works without touching this."
      />

      <div
        className={
          isExpanded
            ? 'grid grid-cols-[0.95fr_1.05fr] items-start gap-4'
            : 'space-y-4'
        }
      >
        <div className="space-y-4">
          {/* 1. Today's session card */}
          <section className="card border-lime/25" aria-labelledby="today-session-heading">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="eyebrow text-lime">Today&rsquo;s session</p>
                <h2 id="today-session-heading" className="mt-1.5 truncate text-heading-lg text-cream">
                  {todaySession ? todaySession.name : 'No custom session yet'}
                </h2>
              </div>
              {todaySession && (
                <span className="shrink-0 rounded-full border border-lime/30 bg-lime/10 px-2.5 py-1 text-caption-sm font-bold text-lime">
                  {TIER_LABEL[todaySession.tier]}
                </span>
              )}
            </div>

            {todaySession ? (
              <>
                <p className="mt-1.5 text-caption text-muted">
                  {todaySession.items.length} exercises · {currentSetCount} sets · ~{currentEstMin}{' '}
                  min
                  {todaySession.mode === 'timer' ? ' · timer fast lane' : ''}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {todaySession.items.slice(0, 4).map((item, idx) => {
                    const ex = findExercise(allExercises, item.exerciseId);
                    return (
                      <span
                        key={`${item.exerciseId}-${idx}`}
                        className="rounded-full border border-line bg-black/25 px-2.5 py-1 text-caption-sm font-semibold text-cream"
                      >
                        {ex?.name ?? 'Exercise'}
                      </span>
                    );
                  })}
                  {todaySession.items.length > 4 && (
                    <span className="rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-caption-sm text-muted">
                      +{todaySession.items.length - 4} more
                    </span>
                  )}
                </div>
              </>
            ) : (
              <p className="mt-1.5 text-body text-muted">
                Pick a template below, add moves from the library, or keep using your default
                session from Home.
              </p>
            )}

            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/session')}
                className="btn-primary flex-1"
              >
                <Play size={16} fill="currentColor" aria-hidden="true" />
                Start
              </button>
              <button
                type="button"
                onClick={() => setBuilderOpen(true)}
                className="btn-secondary min-h-[54px] w-auto shrink-0 gap-1.5 px-4 text-caption"
              >
                <Pencil size={15} className="text-lime" aria-hidden="true" />
                Edit session
              </button>
            </div>
          </section>

          {/* 2. Templates */}
          <section className="card" aria-labelledby="templates-heading">
            <div className="flex items-center justify-between gap-2">
              <p className="eyebrow">Templates</p>
              <span className="text-caption-sm font-bold text-muted">
                {allTemplates.length} plans
              </span>
            </div>
            <h2 id="templates-heading" className="mt-1.5 text-heading text-cream">
              Quick starts.
            </h2>

            <ul className="mt-3.5 grid grid-cols-2 gap-2.5">
              {allTemplates.map((tpl) => {
                const tplMin = estimateDurationMin(
                  tpl.items.map((i) => ({
                    exerciseId: i.exerciseId,
                    sets: Array.from({ length: i.sets }, () => ({ reps: i.reps })),
                  })),
                  allExercises,
                  tpl.durationMin,
                );
                return (
                  <li key={tpl.id}>
                    <button
                      type="button"
                      onClick={() => setPreviewTemplate(tpl)}
                      className="flex h-full min-h-[86px] w-full flex-col justify-between rounded-[14px] border border-line bg-black/20 p-3 text-left transition hover:border-lime/35"
                    >
                      <div className="flex w-full items-start justify-between gap-1.5">
                        <span className="line-clamp-2 text-caption font-bold text-cream">
                          {tpl.name}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full border border-lime/25 bg-lime/[0.08] px-2 py-0.5 text-[10px] font-bold text-lime">
                          {TIER_LABEL[tpl.tier]}
                        </span>
                        <span className="text-[11px] font-semibold text-muted">
                          ~{tplMin}m
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* 3. Exercise library */}
        <section className="card" aria-labelledby="library-heading">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">Exercise library</p>
              <h2 id="library-heading" className="mt-1.5 text-heading text-cream">
                {allExercises.length} exercises.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setNewExOpen(true)}
              className="btn-pill min-h-[44px] shrink-0 px-3.5 text-caption-sm"
            >
              <Plus size={14} aria-hidden="true" />
              New exercise
            </button>
          </div>

          {/* Search */}
          <div className="relative mt-3.5">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search exercises…"
              aria-label="Search exercise library"
              className="input pl-10"
            />
          </div>

          {/* Muscle filter chips */}
          <div
            className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1"
            role="group"
            aria-label="Filter by muscle"
          >
            <button
              type="button"
              onClick={() => setMuscleFilter('all')}
              aria-pressed={muscleFilter === 'all'}
              className={[
                'min-h-[44px] shrink-0 rounded-full border px-3 text-caption-sm font-bold transition',
                muscleFilter === 'all'
                  ? 'border-lime bg-lime text-ink'
                  : 'border-line bg-white/[0.04] text-muted hover:text-cream',
              ].join(' ')}
            >
              All muscles
            </button>
            {MUSCLE_GROUPS.map((muscle) => (
              <button
                key={muscle}
                type="button"
                onClick={() => setMuscleFilter(muscle)}
                aria-pressed={muscleFilter === muscle}
                className={[
                  'min-h-[44px] shrink-0 rounded-full border px-3 text-caption-sm font-bold capitalize transition',
                  muscleFilter === muscle
                    ? 'border-lime bg-lime text-ink'
                    : 'border-line bg-white/[0.04] text-muted hover:text-cream',
                ].join(' ')}
              >
                {muscle}
              </button>
            ))}
          </div>

          {/* Equipment filter chips */}
          <div
            className="no-scrollbar mt-1.5 flex gap-1.5 overflow-x-auto pb-1"
            role="group"
            aria-label="Filter by equipment"
          >
            <button
              type="button"
              onClick={() => setEquipFilter('all')}
              aria-pressed={equipFilter === 'all'}
              className={[
                'min-h-[44px] shrink-0 rounded-full border px-3 text-caption-sm font-bold transition',
                equipFilter === 'all'
                  ? 'border-lime/50 bg-lime/15 text-lime'
                  : 'border-line bg-black/20 text-muted hover:text-cream',
              ].join(' ')}
            >
              Any gear
            </button>
            {EQUIPMENT_TYPES.map((equip) => (
              <button
                key={equip}
                type="button"
                onClick={() => setEquipFilter(equip)}
                aria-pressed={equipFilter === equip}
                className={[
                  'min-h-[44px] shrink-0 rounded-full border px-3 text-caption-sm font-bold capitalize transition',
                  equipFilter === equip
                    ? 'border-lime/50 bg-lime/15 text-lime'
                    : 'border-line bg-black/20 text-muted hover:text-cream',
                ].join(' ')}
              >
                {equip}
              </button>
            ))}
          </div>

          <ul className="mt-3.5 max-h-[520px] space-y-2 overflow-y-auto pr-0.5">
            {filteredExercises.map((ex) => (
              <li
                key={ex.id}
                className="flex items-center gap-2 rounded-[14px] border border-line bg-black/20 p-2.5"
              >
                <button
                  type="button"
                  onClick={() => setDetailExercise(ex)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="flex items-center gap-1.5 truncate text-body font-bold text-cream">
                    <span className="truncate">{ex.name}</span>
                    {ex.isCustom && (
                      <span className="shrink-0 rounded-full bg-lime/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-lime">
                        Custom
                      </span>
                    )}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-line bg-white/[0.04] px-2 py-0.5 text-[10px] font-bold capitalize text-muted">
                      {ex.muscle}
                    </span>
                    <span className="rounded-full border border-line bg-white/[0.04] px-2 py-0.5 text-[10px] font-bold capitalize text-muted">
                      {ex.equipment}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAdd(ex)}
                  aria-label={`Add ${ex.name} to today's session`}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] border border-lime/30 bg-lime/[0.08] text-lime transition hover:bg-lime hover:text-ink"
                >
                  <Plus size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
            {filteredExercises.length === 0 && (
              <li className="rounded-[14px] border border-dashed border-line py-8 text-center text-caption text-muted">
                No exercises match those filters.
              </li>
            )}
          </ul>
        </section>
      </div>

      {/* Session Builder sheet */}
      {builderOpen && (
        <SessionBuilderSheet
          open={builderOpen}
          onClose={() => setBuilderOpen(false)}
          initialSession={todaySession}
          onSaved={(saved) =>
            showToast("Saved as today's plan.", `${saved.name} · ${TIER_LABEL[saved.tier]}`)
          }
          onTemplateSaved={(tplName) => showToast('Template saved.', tplName)}
        />
      )}

      {/* Template Preview sheet */}
      <BottomSheet
        open={previewTemplate !== null}
        onClose={() => setPreviewTemplate(null)}
        title={previewTemplate?.name ?? 'Template'}
        subtitle={
          previewTemplate
            ? `${TIER_LABEL[previewTemplate.tier]} · ${previewTemplate.items.length} exercises`
            : undefined
        }
      >
        {previewTemplate && (
          <div className="space-y-4">
            <ul className="space-y-2">
              {previewTemplate.items.map((item, idx) => {
                const ex = findExercise(allExercises, item.exerciseId);
                return (
                  <li
                    key={`${item.exerciseId}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-[13px] border border-line bg-black/25 px-3.5 py-2.5"
                  >
                    <span className="min-w-0 truncate text-body font-semibold text-cream">
                      {ex?.name ?? 'Exercise'}
                    </span>
                    <span className="shrink-0 text-caption-sm font-bold text-muted">
                      {item.sets} × {item.reps}
                    </span>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={() => handleUseTemplate(previewTemplate)}
              className="btn-primary"
            >
              Use today
            </button>
            {previewTemplate.isCustom && (
              <button
                type="button"
                onClick={() => {
                  deleteTemplate(previewTemplate.id);
                  setPreviewTemplate(null);
                  showToast('Template deleted.');
                }}
                className="btn-secondary min-h-[46px] gap-1.5 text-caption"
              >
                <Trash2 size={14} aria-hidden="true" />
                Delete template
              </button>
            )}
          </div>
        )}
      </BottomSheet>

      {/* Exercise Detail sheet */}
      <BottomSheet
        open={detailExercise !== null}
        onClose={() => setDetailExercise(null)}
        title={detailExercise?.name ?? 'Exercise'}
        subtitle={
          detailExercise
            ? `${detailExercise.muscle} · ${detailExercise.equipment}`
            : undefined
        }
      >
        {detailExercise && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[13px] border border-line bg-black/25 p-3">
                <p className="text-caption-sm text-muted">Muscle</p>
                <p className="mt-0.5 text-body font-bold capitalize text-cream">
                  {detailExercise.muscle}
                </p>
              </div>
              <div className="rounded-[13px] border border-line bg-black/25 p-3">
                <p className="text-caption-sm text-muted">Equipment</p>
                <p className="mt-0.5 text-body font-bold capitalize text-cream">
                  {detailExercise.equipment}
                </p>
              </div>
              <div className="col-span-2 rounded-[13px] border border-line bg-black/25 p-3">
                <p className="text-caption-sm text-muted">Default prescription</p>
                <p className="mt-0.5 text-body font-bold text-cream">
                  {detailExercise.defaultSets} sets × {detailExercise.defaultReps}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                handleQuickAdd(detailExercise);
                setDetailExercise(null);
              }}
              className="btn-primary"
            >
              <Dumbbell size={16} aria-hidden="true" />
              Add to today&rsquo;s session
            </button>
          </div>
        )}
      </BottomSheet>

      {/* + New Exercise sheet */}
      <BottomSheet
        open={newExOpen}
        onClose={() => setNewExOpen(false)}
        title="New exercise"
        subtitle="Saved straight to the top of your library on this device."
      >
        <form onSubmit={handleCreateExercise} className="space-y-3.5">
          <label className="block">
            <span className="mb-1.5 block text-caption-sm font-bold text-muted">Name</span>
            <input
              type="text"
              required
              maxLength={48}
              value={newExName}
              onChange={(e) => setNewExName(e.target.value)}
              placeholder="Cable fly, Split squat…"
              className="input"
            />
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="mb-1.5 block text-caption-sm font-bold text-muted">Muscle</span>
              <select
                value={newExMuscle}
                onChange={(e) => setNewExMuscle(e.target.value as MuscleGroup)}
                className="input capitalize"
              >
                {MUSCLE_GROUPS.map((m) => (
                  <option key={m} value={m} className="bg-app text-cream">
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-caption-sm font-bold text-muted">Equipment</span>
              <select
                value={newExEquip}
                onChange={(e) => setNewExEquip(e.target.value as EquipmentType)}
                className="input capitalize"
              >
                {EQUIPMENT_TYPES.map((eq) => (
                  <option key={eq} value={eq} className="bg-app text-cream">
                    {eq}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="mb-1.5 block text-caption-sm font-bold text-muted">
                Default sets
              </span>
              <input
                type="number"
                min={1}
                max={8}
                value={newExSets}
                onChange={(e) => setNewExSets(Number(e.target.value) || 3)}
                className="input"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-caption-sm font-bold text-muted">
                Default reps
              </span>
              <input
                type="text"
                maxLength={16}
                value={newExReps}
                onChange={(e) => setNewExReps(e.target.value)}
                placeholder="8-12"
                className="input"
              />
            </label>
          </div>
          <button type="submit" className="btn-primary">
            Save exercise
          </button>
        </form>
      </BottomSheet>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
