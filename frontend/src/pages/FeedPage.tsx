import { useEffect, useMemo, useState } from 'react';
import { Heart, MessageCircle, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ScreenHeader } from '../components/ScreenHeader';
import { Toast, type ToastData } from '../components/Toast';
import { TIER_LABEL, type Post } from '../lib/types';
import { useAppStore } from '../store/appStore';

function relativeTime(timestamp: number) {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function PostCard({ post }: { post: Post }) {
  const crew = useAppStore((state) => state.crew);
  const profile = useAppStore((state) => state.profile);
  const likedPosts = useAppStore((state) => state.likedPosts);
  const togglePostLike = useAppStore((state) => state.togglePostLike);
  const [expanded, setExpanded] = useState(false);
  const member = crew?.members.find((item) => item.id === post.authorId);
  const liked = likedPosts.includes(post.id);
  const name = post.authorId === profile?.id ? profile.name : member?.name ?? 'Crew member';
  const exerciseLine = post.exercises.map((item) => item.name);

  return <article className="card">
    <div className="flex items-center gap-2.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-white/[0.04] text-xl">{post.authorId === profile?.id ? profile.avatar : member?.avatar ?? '🏋️'}</span>
      <div className="min-w-0 flex-1"><p className="truncate text-caption font-bold text-cream">{name}</p><p className="text-caption-sm text-muted">{relativeTime(post.createdAt)}</p></div>
      <span className="rounded-full border border-lime/25 bg-lime/[0.08] px-2.5 py-1 text-caption-sm font-bold text-lime">{TIER_LABEL[post.tier]}</span>
    </div>
    <h2 className="mt-4 text-heading text-cream">{post.sessionTitle}</h2>
    <p className="mt-1 text-caption text-muted">{post.durationMin} min <span className="mx-1">·</span>{post.exercises.reduce((sum, item) => sum + item.sets, 0)} sets <span className="mx-1">·</span>{post.exercises.length} exercises</p>
    {exerciseLine.length > 0 && <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="mt-3 text-left text-caption text-muted hover:text-cream">{expanded ? exerciseLine.map((name, index) => <span key={name + index} className="mr-1.5 inline-block rounded-full border border-line px-2.5 py-1">{name}</span>) : `${exerciseLine.slice(0, 2).join(', ')}${exerciseLine.length > 2 ? `, … +${exerciseLine.length - 2} more` : ''}`}</button>}
    {post.note && <p className="mt-3 text-body text-cream">&ldquo;{post.note}&rdquo;</p>}
    {post.photoDataUrl && <img src={post.photoDataUrl} alt={`Photo from ${post.sessionTitle}`} className="mt-3 max-h-72 w-full rounded-[14px] object-cover" />}
    <div className="mt-4 flex items-center gap-4 border-t border-line pt-3">
      <button type="button" onClick={() => togglePostLike(post.id)} aria-pressed={liked} aria-label={`${liked ? 'Unlike' : 'Like'} ${post.sessionTitle}`} className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-caption font-bold ${liked ? 'bg-lime/10 text-lime' : 'text-muted hover:text-cream'}`}><Heart size={17} fill={liked ? 'currentColor' : 'none'} />{post.likes.length}</button>
      <span className="inline-flex min-h-[44px] items-center gap-1.5 text-caption text-muted"><MessageCircle size={16} />0</span>
    </div>
  </article>;
}

export function FeedPage() {
  const posts = useAppStore((state) => state.posts);
  const ensureSimulatedPosts = useAppStore((state) => state.ensureSimulatedPosts);
  const crew = useAppStore((state) => state.crew);
  const profile = useAppStore((state) => state.profile);
  const [scope, setScope] = useState<'all' | 'following'>('all');
  const [period, setPeriod] = useState<'today' | 'week'>('week');
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [toastId, setToastId] = useState(0);
  const likeBubblePending = useAppStore((state) => state.likeBubblePending);
  useEffect(() => { ensureSimulatedPosts(); }, [ensureSimulatedPosts]);
  useEffect(() => {
    if (!likeBubblePending) return;
    setToastId((id) => id + 1);
    setToast({ id: toastId + 1, title: 'Twin liked your post', body: 'Your crew saw you show up.' });
  }, [likeBubblePending]);
  const visible = useMemo(() => posts.filter((post) => post.visibility === 'crew').filter((post) => scope === 'all' || post.authorId === profile?.id || crew?.members.some((member) => member.id === post.authorId)).filter((post) => period === 'week' ? Date.now() - post.createdAt < 7 * 86400000 : new Date(post.createdAt).toDateString() === new Date().toDateString()).sort((a, b) => b.createdAt - a.createdAt), [posts, scope, period, crew, profile]);
  const refresh = () => { setRefreshing(true); ensureSimulatedPosts(); window.setTimeout(() => setRefreshing(false), 450); };

  return <div>
    <ScreenHeader eyebrow="Crew receipts" title="Crew feed" subtitle="The work your crew showed up for." />
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div className="flex gap-1 rounded-full border border-line bg-white/[0.03] p-1">{(['all', 'following'] as const).map((value) => <button key={value} type="button" onClick={() => setScope(value)} className={`min-h-[38px] rounded-full px-3 text-caption-sm font-bold capitalize ${scope === value ? 'bg-lime text-ink' : 'text-muted'}`}>{value}</button>)}</div>
      <div className="flex gap-1 rounded-full border border-line bg-white/[0.03] p-1">{(['today', 'week'] as const).map((value) => <button key={value} type="button" onClick={() => setPeriod(value)} className={`min-h-[38px] rounded-full px-3 text-caption-sm font-bold ${period === value ? 'bg-lime text-ink' : 'text-muted'}`}>{value === 'week' ? 'This week' : 'Today'}</button>)}</div>
      <button type="button" onClick={refresh} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line px-3 text-caption-sm font-bold text-muted" aria-label="Refresh feed"><RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh</button>
    </div>
    <div className="space-y-3">{visible.map((post) => <PostCard key={post.id} post={post} />)}</div>
    {visible.length === 0 && <section className="card py-9 text-center"><h2 className="text-heading text-cream">No posts yet.</h2><p className="mx-auto mt-2 max-w-[34ch] text-body text-muted">Finish a session and post it — or nudge the crew.</p><Link to="/train" className="btn-pill mt-5">Go to Train</Link></section>}
    <Toast toast={toast} onDismiss={() => setToast(null)} />
  </div>;
}
