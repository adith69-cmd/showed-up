import { useMemo, useState } from 'react';
import { Camera, Check, ImagePlus, Send, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { CheckIn, TodaySession } from '../lib/types';
import { TIER_LABEL } from '../lib/types';
import { findExercise, mergeExercises } from '../data/exercises';
import { useAppStore } from '../store/appStore';

export function PostComposer({ checkIn, session, sessionTitle }: { checkIn: CheckIn; session: TodaySession | null; sessionTitle: string }) {
  const navigate = useNavigate();
  const profile = useAppStore((state) => state.profile);
  const crew = useAppStore((state) => state.crew);
  const customExercises = useAppStore((state) => state.customExercises);
  const createPost = useAppStore((state) => state.createPost);
  const addSimulatedLikes = useAppStore((state) => state.addSimulatedLikes);
  const allExercises = useMemo(() => mergeExercises(customExercises), [customExercises]);
  const [title, setTitle] = useState(session?.name ?? sessionTitle);
  const [note, setNote] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>();
  const [visibility, setVisibility] = useState<'crew' | 'private'>('crew');
  const [error, setError] = useState('');
  const items = (session?.items ?? []).map((item) => {
    const exercise = findExercise(allExercises, item.exerciseId);
    return { name: exercise?.name ?? 'Exercise', sets: item.sets.length, reps: item.sets[0]?.reps ?? '1' };
  });
  const exerciseCount = items.length || checkIn.exercisesDone?.length || 0;
  const totalSets = items.reduce((sum, item) => sum + item.sets, 0) || exerciseCount;
  const exerciseNames = items.length ? items.map((item) => item.name) : (checkIn.exercisesDone ?? []);

  const pickPhoto = (file?: File) => {
    if (!file) return;
    if (file.size > 1_500_000) { setError('That image is too large. Choose one under 1.5 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const post = () => {
    const created = createPost({ sessionTitle: title.trim() || 'Today’s session', tier: checkIn.tier === 'rest' ? 'tiny' : checkIn.tier,
      durationMin: checkIn.durationMin, exercises: items.length ? items : (checkIn.exercisesDone ?? []).map((name) => ({ name, sets: 1, reps: 'done' })),
      note: note.trim() || undefined, photoDataUrl, visibility });
    if (visibility === 'crew') {
      const members = (crew?.members ?? []).filter((member) => !member.isSelf);
      if (members.length) window.setTimeout(() => {
        const shuffled = [...members].sort(() => Math.random() - 0.5);
        addSimulatedLikes(created.id, shuffled.slice(0, Math.min(members.length, 1 + Math.floor(Math.random() * 2))).map((member) => member.id));
      }, 1000 + Math.random() * 2000);
    }
    navigate('/feed');
  };

  return <main className="mx-auto w-full max-w-[560px] pb-8">
    <header className="mb-5 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-lime text-ink shadow-btn-lime"><Check size={34} strokeWidth={3} /></div>
      <h1 className="mt-4 text-display text-cream">Checkmark secured. No cap.</h1>
      <p className="mt-2 text-body text-muted">{checkIn.durationMin} min · {TIER_LABEL[checkIn.tier]} · {profile?.name ?? 'You'}</p>
    </header>
    <section className="card space-y-4" aria-label="Post session">
      <label className="block text-caption font-bold text-muted">Session title
        <input value={title} onChange={(event) => setTitle(event.target.value.slice(0, 60))} maxLength={60} className="input mt-1.5" />
      </label>
      <p className="text-caption text-muted">{checkIn.durationMin} min <span className="mx-1">·</span>{TIER_LABEL[checkIn.tier]} <span className="mx-1">·</span>{exerciseCount} exercises <span className="mx-1">·</span>{totalSets} sets</p>
      {exerciseNames.length > 0 && <div className="flex flex-wrap gap-2">{exerciseNames.map((name, index) => <span key={`${name}-${index}`} className="rounded-full border border-line bg-white/[0.04] px-3 py-1.5 text-caption-sm text-cream">{name}{items[index] ? ` · ${items[index].sets} sets` : ''}</span>)}</div>}
      <label className="block text-caption font-bold text-muted">Note <span className="font-normal">(optional)</span>
        <textarea value={note} onChange={(event) => setNote(event.target.value.slice(0, 200))} maxLength={200} rows={3} placeholder="one line for the crew. optional." className="textarea mt-1.5" />
        <span className="mt-1 block text-right text-caption-sm font-normal">{note.length}/200</span>
      </label>
      <div>
        <label className="btn-secondary min-h-[44px] cursor-pointer"><ImagePlus size={16} /> Add photo <input type="file" accept="image/*" className="sr-only" onChange={(event) => pickPhoto(event.target.files?.[0])} /></label>
        {photoDataUrl && <div className="relative mt-3 w-fit"><img src={photoDataUrl} alt="Selected workout" className="max-h-44 rounded-xl" /><button type="button" aria-label="Remove photo" onClick={() => setPhotoDataUrl(undefined)} className="absolute -right-2 -top-2 rounded-full bg-ink p-1 text-cream"><X size={16} /></button></div>}
        {error && <p role="alert" className="mt-2 text-caption text-red-300">{error}</p>}
      </div>
      <fieldset><legend className="mb-2 text-caption font-bold text-muted">Visibility</legend><div className="flex gap-2">{(['crew', 'private'] as const).map((option) => <button key={option} type="button" onClick={() => setVisibility(option)} className={`min-h-[44px] flex-1 rounded-full border px-3 text-caption font-bold capitalize ${visibility === option ? 'border-lime bg-lime text-ink' : 'border-line text-muted'}`}>{option === 'private' ? 'Only me' : 'Crew'}</button>)}</div></fieldset>
      <button type="button" onClick={post} className="btn-primary w-full"><Send size={16} /> Post</button>
      <button type="button" onClick={() => navigate('/')} className="btn-secondary w-full">Skip</button>
    </section>
    <p className="mt-3 flex items-center justify-center gap-1 text-center text-caption-sm text-muted"><Camera size={13} /> Photos are stored in this browser only.</p>
  </main>;
}
