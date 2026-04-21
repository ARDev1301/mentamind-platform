const PREFIX = 'mm_v1_';

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* quota or private mode */
  }
}

export function readString(key: string, fallback: string): string {
  try {
    return localStorage.getItem(PREFIX + key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeString(key: string, value: string): void {
  try {
    localStorage.setItem(PREFIX + key, value);
  } catch {
    /* noop */
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* noop */
  }
}

export const keys = {
  consent: 'consent',
  displayName: 'display_name',
  posts: 'posts',
  chat: 'chat_messages',
  journal: 'journal_entries',
  mood: 'mood_log',
  screeningHistory: 'screening_history',
  breathingSessions: 'breathing_sessions',
  leads: 'institutional_leads',
  theme: 'theme',
  deviceSeed: 'device_seed',
  session: 'session',
} as const;
