import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  GripVertical,
  Minus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  estimateDurationMin,
  findExercise,
  mergeExercises,
  stepReps,
  tierFromDuration,
} from '../data/exercises';
import { makeId } from '../lib/date';
import {
  TIER_LABEL,
  type PlannedItem,
  type TodaySession,
} from '../lib/types';
import { useAppStore } from '../store/appStore';
import { BottomSheet } from './BottomSheet';

type SessionBuilderSheetProps = {
  open: boolean;
  onClose: () => void;
  initialSession?: TodaySession | null;
  onSaved?: (session: TodaySession) => void;
  onTemplateSaved?: (name: string) => void;
};

/**
 * Hevy-style session builder bottom sheet (Stage 7).
 * - Editable session name
 * - Multi-select library picker
 * - Inline editable set rows (Set 1 — reps), + Add set / − Remove set
 * - Reorder via drag handle or up/down buttons, remove exercise
 * - Live estimated duration + auto-assigned tier badge
 * - Save as today's plan (lime) + Save as template (secondary pill)
 */
export function SessionBuilderSheet({
  open,
  onClose,
  initialSession,
  onSaved,
  onTemplateSaved,
}: SessionBuilderSheetProps) {
  const customExercises = useAppStore((state) => state.customExercises);
  const setTodaySession = useAppStore((state) => state.setTodaySession);
  const saveTemplate = useAppStore((state) => state.saveTemplate);

  const allExercises = useMemo(() => mergeExercises(customExercises), [customExercises]);

  const [name, setName] = useState(initialSession?.name ?? "Today's session");
  const [items, setItems] = useState<PlannedItem[]>(() =>
    initialSession?.items
      ? initialSession.items.map((item) => ({
          exerciseId: item.exerciseId,
          sets: item.sets.map((s) => ({ reps: s.reps, done: false })),
        }))
      : [],
  );
  const [picking, setPicking] = useState(false);
  const [pickQuery, setPickQuery] = useState('');
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Editing a timer template (walk / stretch / mobility reset) keeps its fixed
  // timer fast lane when saved back; set-based sessions estimate from their sets.
  const timerFixedMin =
    initialSession?.mode === 'timer' && initialSession.durationMin
      ? initialSession.durationMin
      : undefined;
  const estMin =
    items.length === 0 ? 0 : estimateDurationMin(items, allExercises, timerFixedMin);
  const tier = tierFromDuration(estMin);

  const filteredPickExercises = useMemo(() => {
    const q = pickQuery.trim().toLowerCase();
    if (!q) return allExercises;
    return allExercises.filter(
      (ex) =>
        ex.name.toLowerCase().includes(q) ||
        ex.muscle.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q),
    );
  }, [allExercises, pickQuery]);

  const openPicker = () => {
    setPickQuery('');
    setPickedIds([]);
    setPicking(true);
  };

  const togglePick = (id: string) => {
    setPickedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const confirmPicks = () => {
    if (pickedIds.length > 0) {
      const additions: PlannedItem[] = [];
      for (const id of pickedIds) {
        const ex = findExercise(allExercises, id);
        if (!ex) continue;
        additions.push({
          exerciseId: ex.id,
          sets: Array.from({ length: ex.defaultSets }, () => ({
            reps: ex.defaultReps,
            done: false,
          })),
        });
      }
      setItems((prev) => [...prev, ...additions]);
    }
    setPicking(false);
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const addSet = (itemIndex: number) => {
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== itemIndex) return item;
        const lastReps = item.sets[item.sets.length - 1]?.reps ?? '8-12';
        return { ...item, sets: [...item.sets, { reps: lastReps, done: false }] };
      }),
    );
  };

  const removeSet = (itemIndex: number) => {
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== itemIndex || item.sets.length <= 1) return item;
        return { ...item, sets: item.sets.slice(0, -1) };
      }),
    );
  };

  const updateSetReps = (itemIndex: number, setIndex: number, reps: string) => {
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== itemIndex) return item;
        return {
          ...item,
          sets: item.sets.map((s, sIdx) => (sIdx === setIndex ? { ...s, reps } : s)),
        };
      }),
    );
  };

  const stepSetReps = (itemIndex: number, setIndex: number, delta: number) => {
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== itemIndex) return item;
        return {
          ...item,
          sets: item.sets.map((s, sIdx) =>
            sIdx === setIndex ? { ...s, reps: stepReps(s.reps, delta) } : s,
          ),
        };
      }),
    );
  };

  const handleSaveToday = () => {
    if (items.length === 0) return;
    const session: TodaySession = {
      id: initialSession?.id ?? makeId('session'),
      name: name.trim() || 'Custom session',
      tier,
      items,
      mode: timerFixedMin ? 'timer' : 'sets',
      ...(timerFixedMin ? { durationMin: timerFixedMin } : {}),
    };
    setTodaySession(session);
    onSaved?.(session);
    onClose();
  };

  const handleSaveTemplate = () => {
    if (items.length === 0) return;
    const tplName = name.trim() || 'Saved session';
    saveTemplate({
      name: tplName,
      tier,
      mode: timerFixedMin ? 'timer' : 'sets',
      ...(timerFixedMin ? { durationMin: timerFixedMin } : {}),
      items: items.map((item) => ({
        exerciseId: item.exerciseId,
        sets: item.sets.length,
        reps: item.sets[0]?.reps ?? '8-12',
      })),
    });
    onTemplateSaved?.(tplName);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={picking ? 'Add exercises' : "Today's session"}
      subtitle={
        picking
          ? 'Select one or more exercises from your library.'
          : 'Edit moves, sets and reps. Tier updates automatically from duration.'
      }
    >
      {picking ? (
        <div className="space-y-3">
          <div className="relative">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={pickQuery}
              onChange={(e) => setPickQuery(e.target.value)}
              placeholder="Search exercises, muscle, equipment…"
              className="input pl-10"
              autoFocus
            />
          </div>

          <ul className="max-h-[42dvh] space-y-2 overflow-y-auto pr-1">
            {filteredPickExercises.map((ex) => {
              const selected = pickedIds.includes(ex.id);
              return (
                <li key={ex.id}>
                  <button
                    type="button"
                    onClick={() => togglePick(ex.id)}
                    aria-pressed={selected}
                    className={[
                      'flex min-h-[54px] w-full items-center gap-3 rounded-[14px] border px-3.5 py-2.5 text-left transition',
                      selected
                        ? 'border-lime/50 bg-lime/10'
                        : 'border-line bg-black/20 hover:border-lime/30',
                    ].join(' ')}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-bold text-cream">
                        {ex.name}
                      </span>
                      <span className="block text-caption-sm capitalize text-muted">
                        {ex.muscle} · {ex.equipment} · {ex.defaultSets}×{ex.defaultReps}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={[
                        'grid h-7 w-7 shrink-0 place-items-center rounded-full border',
                        selected
                          ? 'border-lime bg-lime text-ink'
                          : 'border-line bg-white/[0.04] text-muted',
                      ].join(' ')}
                    >
                      {selected ? <Check size={14} strokeWidth={3} /> : <Plus size={14} />}
                    </span>
                  </button>
                </li>
              );
            })}
            {filteredPickExercises.length === 0 && (
              <li className="py-6 text-center text-caption text-muted">
                No exercises match that search.
              </li>
            )}
          </ul>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPicking(false)}
              className="btn-secondary min-h-[48px] text-caption"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmPicks}
              className="btn-primary h-[48px] text-caption"
            >
              Done {pickedIds.length > 0 ? `(${pickedIds.length})` : ''}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-caption-sm font-bold text-muted">
              Session name
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="Push day, 10-min walk…"
              className="input"
            />
          </label>

          {items.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-line bg-black/20 p-5 text-center">
              <p className="text-body font-bold text-cream">No exercises yet.</p>
              <p className="mt-1 text-caption text-muted">
                Add one or more moves from the library below.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item, itemIdx) => {
                const ex = findExercise(allExercises, item.exerciseId);
                return (
                  <li
                    key={`${item.exerciseId}-${itemIdx}`}
                    onDragOver={(e) => {
                      if (dragIndex !== null) e.preventDefault();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragIndex !== null && dragIndex !== itemIdx) {
                        moveItem(dragIndex, itemIdx);
                      }
                      setDragIndex(null);
                    }}
                    className={[
                      'rounded-[15px] border bg-black/25 p-3 transition',
                      dragIndex === itemIdx ? 'border-lime/45' : 'border-line',
                    ].join(' ')}
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
                      <span
                        draggable
                        onDragStart={(e) => {
                          setDragIndex(itemIdx);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(itemIdx));
                        }}
                        onDragEnd={() => setDragIndex(null)}
                        aria-hidden="true"
                        title="Drag to reorder"
                        className="grid h-11 w-6 shrink-0 cursor-grab place-items-center text-muted active:cursor-grabbing"
                      >
                        <GripVertical size={16} />
                      </span>
                      <div className="min-w-[104px] flex-1">
                        <p className="truncate text-body font-bold text-cream">
                          {ex?.name ?? 'Exercise'}
                        </p>
                        {ex && (
                          <p className="text-caption-sm capitalize text-muted">
                            {ex.muscle} · {ex.equipment}
                          </p>
                        )}
                      </div>
                      <div className="ml-auto flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveItem(itemIdx, itemIdx - 1)}
                          disabled={itemIdx === 0}
                          aria-label="Move exercise up"
                          className="grid h-11 w-11 place-items-center rounded-[11px] border border-line bg-white/[0.04] text-muted transition hover:text-cream disabled:opacity-35"
                        >
                          <ArrowUp size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(itemIdx, itemIdx + 1)}
                          disabled={itemIdx === items.length - 1}
                          aria-label="Move exercise down"
                          className="grid h-11 w-11 place-items-center rounded-[11px] border border-line bg-white/[0.04] text-muted transition hover:text-cream disabled:opacity-35"
                        >
                          <ArrowDown size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(itemIdx)}
                          aria-label={`Remove ${ex?.name ?? 'exercise'}`}
                          className="grid h-11 w-11 place-items-center rounded-[11px] border border-line bg-white/[0.04] text-muted transition hover:border-white/25 hover:text-cream"
                        >
                          <X size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2.5 space-y-1.5 border-t border-line pt-2.5">
                      {item.sets.map((set, setIdx) => {
                        const canStepDown = stepReps(set.reps, -1) !== set.reps.trim();
                        const canStepUp = stepReps(set.reps, 1) !== set.reps.trim();
                        return (
                          <div key={setIdx} className="flex items-center gap-1.5">
                            <span className="w-11 shrink-0 leading-tight">
                              <span className="block text-caption-sm font-bold text-muted">
                                Set {setIdx + 1}
                              </span>
                              <span className="block text-[10px] font-semibold text-muted/80">
                                reps
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => stepSetReps(itemIdx, setIdx, -1)}
                              disabled={!canStepDown}
                              aria-label={`Decrease ${ex?.name ?? 'exercise'} set ${setIdx + 1} reps`}
                              className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border border-line bg-white/[0.04] text-muted transition hover:text-cream disabled:opacity-35"
                            >
                              <Minus size={14} aria-hidden="true" />
                            </button>
                            <input
                              type="text"
                              inputMode="text"
                              value={set.reps}
                              onChange={(e) => updateSetReps(itemIdx, setIdx, e.target.value)}
                              aria-label={`${ex?.name ?? 'Exercise'} set ${setIdx + 1} reps`}
                              maxLength={16}
                              className="h-11 min-w-0 flex-1 rounded-[10px] border border-line bg-black/30 px-1 text-center text-caption font-bold text-cream focus:border-lime/50 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => stepSetReps(itemIdx, setIdx, 1)}
                              disabled={!canStepUp}
                              aria-label={`Increase ${ex?.name ?? 'exercise'} set ${setIdx + 1} reps`}
                              className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border border-lime/25 bg-lime/[0.06] text-lime transition hover:bg-lime/15 disabled:opacity-35"
                            >
                              <Plus size={14} aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => addSet(itemIdx)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-[10px] border border-lime/25 bg-lime/[0.06] text-caption-sm font-bold text-lime hover:bg-lime/15"
                        >
                          <Plus size={13} aria-hidden="true" />
                          Add set
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSet(itemIdx)}
                          disabled={item.sets.length <= 1}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-[10px] border border-line bg-white/[0.03] text-caption-sm font-bold text-muted hover:text-cream disabled:opacity-40"
                        >
                          <Minus size={13} aria-hidden="true" />
                          Remove set
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <button
            type="button"
            onClick={openPicker}
            className="btn-secondary min-h-[48px] text-caption"
          >
            <Plus size={16} className="text-lime" aria-hidden="true" />
            Add exercise
          </button>

          <div className="space-y-2.5 border-t border-line pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-caption text-muted">
                Est. duration:{' '}
                <span className="font-bold text-cream">{estMin} min</span>
              </span>
              <span className="inline-flex items-center rounded-full border border-lime/30 bg-lime/10 px-2.5 py-1 text-caption-sm font-bold text-lime">
                This counts as: {TIER_LABEL[tier]}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSaveToday}
              disabled={items.length === 0}
              className="btn-primary"
            >
              Save as today&rsquo;s plan
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveTemplate}
                disabled={items.length === 0}
                className="btn-secondary min-h-[46px] flex-1 gap-1.5 text-caption"
              >
                <BookmarkPlus size={15} className="text-lime" aria-hidden="true" />
                Save as template
              </button>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setItems([])}
                  aria-label="Clear session exercises"
                  className="inline-flex min-h-[46px] w-12 shrink-0 items-center justify-center rounded-[14px] border border-line bg-white/[0.04] text-muted hover:text-cream"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
