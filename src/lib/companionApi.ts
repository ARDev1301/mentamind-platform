import type { ChatMessage } from '@/types/domain';
import { getSession } from './session';

type CompanionSummary = {
  turns: number;
  assistantTurns: number;
  dominantSentiment: string;
  themes: string[];
  recommendation: string;
};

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
  };
}

async function readJsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function listCompanionSession(): Promise<ChatMessage[]> {
  const res = await fetch(apiUrl('/api/companion/session'), {
    headers: authHeaders(),
    credentials: 'include',
  });
  const data = await readJsonOrThrow<{ messages: ChatMessage[] }>(res);
  return data.messages;
}

export async function sendCompanionMessage(text: string): Promise<{
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  crisis: boolean;
}> {
  const res = await fetch(apiUrl('/api/companion/message'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    credentials: 'include',
    body: JSON.stringify({ text }),
  });
  return readJsonOrThrow<{ userMessage: ChatMessage; assistantMessage: ChatMessage; crisis: boolean }>(res);
}

export async function getCompanionSummary(): Promise<CompanionSummary> {
  const res = await fetch(apiUrl('/api/companion/summary'), {
    headers: authHeaders(),
    credentials: 'include',
  });
  const data = await readJsonOrThrow<{ summary: CompanionSummary }>(res);
  return data.summary;
}

