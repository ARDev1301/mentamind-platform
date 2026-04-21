import { useEffect, useMemo, useState } from 'react';
import { Flag, Heart, MessageCircle } from 'lucide-react';
import { getOrCreateDisplayName } from '@/lib/anonymousName';
import {
  createCommunityPost,
  createCommunityReply,
  flagCommunityPost,
  listCommunityPosts,
  listCommunityReplies,
  toggleCommunityLike,
} from '@/lib/communityApi';
import { keys, writeJson } from '@/lib/storage';
import type { CommunityPost, CommunityReply } from '@/types/domain';

const MAX_LEN = 400;
const MAX_REPLY_LEN = 280;

export function SafeSpacePage() {
  const displayName = useMemo(() => getOrCreateDisplayName(), []);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [repliesByPost, setRepliesByPost] = useState<Record<string, CommunityReply[]>>({});
  const [openReplies, setOpenReplies] = useState<Record<string, boolean>>({});
  const [flaggedPosts, setFlaggedPosts] = useState<Record<string, boolean>>({});

  const persistPosts = (next: CommunityPost[]) => {
    setPosts(next);
    writeJson(keys.posts, next);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const loaded = await listCommunityPosts();
        persistPosts(loaded);
      } catch {
        setError('Could not load community feed. Please make sure API is running via `npm run dev`.');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const addPost = async () => {
    const trimmed = body.trim();
    if (!trimmed) {
      setError('Write something gentle before posting.');
      return;
    }
    if (trimmed.length > MAX_LEN) {
      setError(`Please keep posts under ${MAX_LEN} characters.`);
      return;
    }
    setSubmitting(true);
    try {
      const created = await createCommunityPost(trimmed);
      persistPosts([created, ...posts]);
      setBody('');
      setError(null);
    } catch {
      setError('Post failed. Log in and ensure API is available.');
    } finally {
      setSubmitting(false);
    }
  };

  const onLike = async (postId: string) => {
    const existing = posts.find((p) => p.id === postId);
    if (!existing) return;
    const currentlyLiked = Boolean(existing.likedByMe);
    const optimistic = posts.map((p) =>
      p.id === postId
        ? {
            ...p,
            likedByMe: !currentlyLiked,
            likes: Math.max(0, (p.likes ?? 0) + (currentlyLiked ? -1 : 1)),
          }
        : p,
    );
    persistPosts(optimistic);
    try {
      const updated = await toggleCommunityLike(postId);
      persistPosts(
        optimistic.map((p) => (p.id === postId ? { ...p, likes: updated.likes, likedByMe: updated.likedByMe } : p)),
      );
    } catch {
      persistPosts(posts);
      setError('Could not update reaction right now.');
    }
  };

  const toggleRepliesFor = async (postId: string) => {
    const nextOpen = !openReplies[postId];
    setOpenReplies((prev) => ({ ...prev, [postId]: nextOpen }));
    if (!nextOpen || repliesByPost[postId]) return;
    try {
      const replies = await listCommunityReplies(postId);
      setRepliesByPost((prev) => ({ ...prev, [postId]: replies }));
    } catch {
      setError('Could not load replies.');
    }
  };

  const addReply = async (postId: string) => {
    const draft = (replyDrafts[postId] ?? '').trim();
    if (!draft) return;
    if (draft.length > MAX_REPLY_LEN) {
      setError(`Replies must be under ${MAX_REPLY_LEN} characters.`);
      return;
    }
    try {
      const created = await createCommunityReply(postId, draft);
      setRepliesByPost((prev) => ({ ...prev, [postId]: [...(prev[postId] ?? []), created] }));
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
      persistPosts(
        posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                replyCount: (p.replyCount ?? 0) + 1,
              }
            : p,
        ),
      );
    } catch {
      setError('Could not add reply. Please check API/auth session.');
    }
  };

  const onFlag = async (postId: string) => {
    if (flaggedPosts[postId]) return;
    try {
      await flagCommunityPost(postId, 'needs_review');
      setFlaggedPosts((prev) => ({ ...prev, [postId]: true }));
    } catch {
      setError('Could not submit moderation flag.');
    }
  };

  return (
    <div className="space-y-8">
      <header className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Safe space</h1>
        <p className="mt-2 text-muted-foreground">
          Anonymous identity: <span className="font-semibold text-foreground">{displayName}</span>. Posts, replies,
          reactions, and flags are routed through the platform API when it is running.
        </p>
      </header>

      <section className="card-pad">
        <label htmlFor="post-body" className="text-sm font-semibold text-foreground">
          Share something supportive or honest
        </label>
        <textarea
          id="post-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          maxLength={MAX_LEN}
          placeholder="How is your week going? What helped today?"
          className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            {body.length}/{MAX_LEN}
          </span>
          {error ? <span className="text-destructive">{error}</span> : null}
        </div>
        <button type="button" onClick={addPost} className="btn-primary mt-4" disabled={submitting}>
          {submitting ? 'Posting...' : 'Post anonymously'}
        </button>
      </section>

      <section aria-label="Community posts">
        <h2 className="text-lg font-semibold text-foreground">Recent posts</h2>
        {loading ? (
          <p className="mt-3 text-sm text-muted-foreground">Loading feed...</p>
        ) : posts.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No posts yet—your words can start the thread.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {posts.map((p) => (
              <li key={p.id} className="card-pad">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-primary">{p.author}</span>
                  <time className="text-xs text-muted-foreground" dateTime={p.createdAt}>
                    {new Date(p.createdAt).toLocaleString()}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{p.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void onLike(p.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs ${
                      p.likedByMe ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5" />
                    {p.likes ?? 0}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleRepliesFor(p.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    {p.replyCount ?? 0}
                  </button>
                  <button
                    type="button"
                    disabled={flaggedPosts[p.id]}
                    onClick={() => void onFlag(p.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground disabled:opacity-50"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {flaggedPosts[p.id] ? 'Flagged' : 'Flag'}
                  </button>
                </div>

                {openReplies[p.id] ? (
                  <div className="mt-3 space-y-2 border-t border-border pt-3">
                    {(repliesByPost[p.id] ?? []).length === 0 ? (
                      <p className="text-xs text-muted-foreground">No replies yet.</p>
                    ) : (
                      <ul className="space-y-2">
                        {(repliesByPost[p.id] ?? []).map((reply) => (
                          <li key={reply.id} className="rounded-lg border border-border bg-muted/40 p-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-foreground">{reply.author}</span>
                              <time className="text-[11px] text-muted-foreground" dateTime={reply.createdAt}>
                                {new Date(reply.createdAt).toLocaleString()}
                              </time>
                            </div>
                            <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{reply.body}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="flex gap-2">
                      <input
                        value={replyDrafts[p.id] ?? ''}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                        placeholder="Reply with support..."
                        className="flex-1 rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs text-foreground"
                      />
                      <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => void addReply(p.id)}>
                        Send
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
