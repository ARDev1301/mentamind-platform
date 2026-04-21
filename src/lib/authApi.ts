import type { ForumIdentity } from './login-identity';
import { loginWithPhrase, logout as clearLocalSession, type AnonymousSession, updateSessionRole } from './session';

function apiUrl(path: string): string {
  const base = import.meta.env.VITE_API_URL as string | undefined;
  if (base) return `${base.replace(/\/$/, '')}${path}`;
  return path;
}

export async function syncLoginToBackend(session: AnonymousSession): Promise<void> {
  try {
    const res = await fetch(apiUrl('/api/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        userId: session.userId,
        recoveryPhrase: session.recoveryPhrase,
        identity: session.identity,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      console.warn('[auth] login sync', res.status, text);
      return;
    }
    const data = (await res.json()) as { role?: AnonymousSession['role'] };
    if (data.role) updateSessionRole(data.role);
  } catch (e) {
    console.warn('[auth] login sync failed (is the API running?)', e);
  }
}

export async function logoutFromBackend(): Promise<void> {
  try {
    await fetch(apiUrl('/api/auth/logout'), { method: 'POST', credentials: 'include' });
  } catch (e) {
    console.warn('[auth] logout request failed', e);
  }
}

export async function logoutComplete(): Promise<void> {
  await logoutFromBackend();
  clearLocalSession();
}

export async function loginWithPhraseAndSync(phrase: string[], identity: ForumIdentity): Promise<AnonymousSession> {
  const session = loginWithPhrase(phrase, identity);
  await syncLoginToBackend(session);
  return session;
}
