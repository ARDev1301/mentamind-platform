import { getSession } from './session';
import type { CommunityPost, CommunityReply } from '@/types/domain';

function apiUrl(path: string): string {
  const base = import.meta.env.VITE_API_URL as string | undefined;
  if (base) return `${base.replace(/\/$/, '')}${path}`;
  return path;
}

function authHeaders(): HeadersInit {
  const session = getSession();
  if (!session) return {};
  return {
    'x-user-id': session.userId,
    'x-display-name': `${session.identity.name} ${session.identity.number}`.trim(),
  };
}

async function readJsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function listCommunityPosts(): Promise<CommunityPost[]> {
  const res = await fetch(apiUrl('/api/community/posts'), {
    headers: authHeaders(),
    credentials: 'include',
  });
  const data = await readJsonOrThrow<{ posts: CommunityPost[] }>(res);
  return data.posts;
}

export async function createCommunityPost(body: string): Promise<CommunityPost> {
  const res = await fetch(apiUrl('/api/community/posts'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    credentials: 'include',
    body: JSON.stringify({ body }),
  });
  const data = await readJsonOrThrow<{ post: CommunityPost }>(res);
  return data.post;
}

export async function toggleCommunityLike(postId: string): Promise<{ likes: number; likedByMe: boolean }> {
  const res = await fetch(apiUrl(`/api/community/posts/${postId}/like`), {
    method: 'POST',
    headers: authHeaders(),
    credentials: 'include',
  });
  return readJsonOrThrow<{ likes: number; likedByMe: boolean }>(res);
}

export async function listCommunityReplies(postId: string): Promise<CommunityReply[]> {
  const res = await fetch(apiUrl(`/api/community/posts/${postId}/replies`), {
    headers: authHeaders(),
    credentials: 'include',
  });
  const data = await readJsonOrThrow<{ replies: CommunityReply[] }>(res);
  return data.replies;
}

export async function createCommunityReply(postId: string, body: string): Promise<CommunityReply> {
  const res = await fetch(apiUrl(`/api/community/posts/${postId}/replies`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    credentials: 'include',
    body: JSON.stringify({ body }),
  });
  const data = await readJsonOrThrow<{ reply: CommunityReply }>(res);
  return data.reply;
}

export async function flagCommunityPost(postId: string, reason: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/community/posts/${postId}/flag`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    credentials: 'include',
    body: JSON.stringify({ reason }),
  });
  await readJsonOrThrow<{ ok: true }>(res);
}

