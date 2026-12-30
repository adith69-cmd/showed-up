import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Check, ImagePlus, X } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { TIER_LABEL, type SessionTemplate, type WorkoutTier } from '../lib/types';

const BASE_DURATIONS = [5, 10, 15, 20, 30];

export type ManualLogPayload = {
  durationMin: number;
  notes?: string;
  photoName?: string;
  exercisesDone: string[];
};

type ManualLogSheetProps = {
  tier: WorkoutTier;
  template: SessionTemplate;
  onClose: () => void;
  onSubmit: (payload: ManualLogPayload) => void;
};

export function ManualLogSheet({ tier, template, onClose, onSubmit }: ManualLogSheetProps) {
  const [selected, setSelected] = useState<string[]>(() =>
    template.exercises.map((exercise) => exercise.name),
  );
  const [durationMin, setDurationMin] = useState(template.durationMin);
  const [notes, setNotes] = useState('');
  const [photoName, setPhotoName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const durations = [...new Set([...BASE_DURATIONS, template.durationMin])].sort((a, b) => a - b);

  const toggleExercise = (name: string) => {
    setSelected((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name],
    );
  };

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) setPhotoName(file.name);
    event.target.value = '';
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    // Keep the plan's order regardless of toggle order.
    const ordered = template.exercises
      .map((exercise) => exercise.name)
      .filter((name) => selected.includes(name));
    onSubmit({
      durationMin,
      notes: notes.trim() ? notes.trim() : undefined,
      photoName: photoName || undefined,
      exercisesDone: ordered,
    });
  };

  return (
    <BottomSheet
      open
      onClose={onClose}
      title="Log it manually"
      subtitle="No stopwatch police. If you moved, it counts."
    >
      <form onSubmit={handleSubmit}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[13px] border border-lime/20 bg-lime/[0.06] px-3.5 py-2.5 text-caption font-semibold">
          <span className="text-lime">
            {TIER_LABEL[tier]} · {template.durationMin} min
          </span>
          <span className="text-muted">· {template.name}</span>
        </div>

        <fieldset className="mt-4">
          <legend className="text-caption font-bold text-cream">
            Moves you finished{' '}
            <span className="font-medium text-muted">(tap to toggle — all count)</span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {template.exercises.map((exercise) => {
              const isSelected = selected.includes(exercise.name);
              return (
                <button
                  key={exercise.name}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleExercise(exercise.name)}
                  className={[
                    'inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-caption font-bold transition active:scale-[0.98]',
                    isSelected
                      ? 'border-lime/45 bg-lime/10 text-cream'
                      : 'border-line bg-white/[0.03] text-muted hover:border-white/20',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className={[
                      'grid h-4 w-4 place-items-center rounded-full border',
                      isSelected ? 'border-lime bg-lime text-ink' : 'border-white/20',
                    ].join(' ')}
                  >
                    {isSelected && <Check size={10} strokeWidth={3.6} />}
                  </span>
                  {exercise.name}
                </button>
              );
            })}
          </div>
          {selected.length === 0 && (
            <p className="mt-2 text-caption-sm text-muted">
              Nothing selected? That&rsquo;s okay — showing up still counts.
            </p>
          )}
        </fieldset>

        <fieldset className="mt-4">
          <legend className="text-caption font-bold text-cream">How long did you move?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {durations.map((minutes) => {
              const isSelected = durationMin === minutes;
              return (
                <button
                  key={minutes}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setDurationMin(minutes)}
                  className={[
                    'min-h-[44px] min-w-[64px] rounded-full border px-4 text-caption font-bold transition active:scale-[0.98]',
                    isSelected
                      ? 'border-lime bg-lime text-ink shadow-btn-lime'
                      : 'border-line bg-white/[0.03] text-muted hover:border-white/20 hover:text-cream',
                  ].join(' ')}
                >
                  {minutes} min
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="mt-4 block">
          <span className="mb-1.5 flex items-center justify-between gap-3 text-caption font-bold text-cream">
            Notes <span className="font-medium text-muted">optional</span>
            <span className="ml-auto text-caption-sm font-medium text-muted">
              {notes.length}/200
            </span>
          </span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value.slice(0, 200))}
            rows={3}
            maxLength={200}
            placeholder="Felt strong? Barely moved? Both count."
            className="textarea"
          />
        </label>

        <div className="mt-4">
          <p className="text-caption font-bold text-cream">
            Photo <span className="font-medium text-muted">optional</span>
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFile}
            tabIndex={-1}
            aria-hidden="true"
          />
          {photoName ? (
            <div className="mt-2 flex items-center gap-2 rounded-[14px] border border-lime/25 bg-lime/[0.06] px-3.5 py-2.5">
              <Camera size={16} className="shrink-0 text-lime" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-caption font-semibold text-cream">
                {photoName}
              </span>
              <button
                type="button"
                onClick={() => setPhotoName('')}
                aria-label="Remove photo"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-white/[0.06] hover:text-cream"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-2 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-white/[0.03] px-4 text-caption font-bold text-cream transition hover:border-lime/30 hover:text-lime"
            >
              <ImagePlus size={16} className="text-lime" aria-hidden="true" />
              Attach a photo
            </button>
          )}
          <p className="mt-1.5 text-caption-sm text-muted">
            Demo mode saves only the file name on this device — the image never leaves your phone.
          </p>
        </div>

        <button type="submit" className="btn-primary mt-5">
          <Check size={18} strokeWidth={3} aria-hidden="true" />
          Log check-in
        </button>
      </form>
    </BottomSheet>
  );
}
