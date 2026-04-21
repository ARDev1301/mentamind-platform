import { phraseToUserId, type ForumIdentity } from './login-identity';
import { keys, readJson, removeKey, writeJson, writeString } from './storage';

export type AnonymousSession = {
  userId: string;
  recoveryPhrase?: string[];
  identity: ForumIdentity;
  role: 'USER' | 'ADMIN' | 'INSTITUTIONAL' | 'PARENT';
  startedAt: string;
};

function isValidSession(raw: unknown): raw is AnonymousSession {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as AnonymousSession;
  return (
    typeof s.userId === 'string' &&
    s.userId.length > 0 &&
    typeof s.identity === 'object' &&
    s.identity !== null &&
    typeof s.identity.name === 'string' &&
    typeof s.identity.number === 'string' &&
    (s.role === 'USER' || s.role === 'ADMIN' || s.role === 'INSTITUTIONAL' || s.role === 'PARENT') &&
    typeof s.startedAt === 'string'
  );
}

export function getSession(): AnonymousSession | null {
  const s = readSession(keys.session);
  if (!isValidSession(s)) return null;
  return s;
}

export function isLoggedIn(): boolean {
  return getSession() !== null;
}

function persistSession(session: AnonymousSession): AnonymousSession {
  // Session cookie is authoritative for backend auth; keep client copy in sessionStorage to avoid persistent secrets.
  writeSession(keys.session, { ...session, recoveryPhrase: undefined });
  writeString(keys.displayName, `${session.identity.name} ${session.identity.number}`.trim());
  return session;
}

/** New or returning session: userId is derived from the 12-word phrase (legacy behavior). */
export function loginWithPhrase(phrase: string[], identity: ForumIdentity): AnonymousSession {
  const session: AnonymousSession = {
    userId: phraseToUserId(phrase),
    recoveryPhrase: phrase,
    identity,
    role: 'USER',
    startedAt: new Date().toISOString(),
  };
  return persistSession(session);
}

/** Ends the active session (local only). Clears display name so the next login can mint a fresh identity. */
export function logout(): void {
  removeSession(keys.session);
  removeKey(keys.displayName);
}

export function updateSessionRole(role: AnonymousSession['role']): void {
  const current = getSession();
  if (!current) return;
  persistSession({ ...current, role });
}

function readSession<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(`mm_v1_${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return readJson<T | null>(key, null);
  }
}

function writeSession<T>(key: string, value: T): void {
  try {
    sessionStorage.setItem(`mm_v1_${key}`, JSON.stringify(value));
  } catch {
    writeJson(key, value);
  }
}

function removeSession(key: string): void {
  try {
    sessionStorage.removeItem(`mm_v1_${key}`);
  } catch {
    removeKey(key);
  }
}
