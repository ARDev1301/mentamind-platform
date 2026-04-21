function apiUrl(path: string): string {
  const base = import.meta.env.VITE_API_URL as string | undefined;
  if (base) return `${base.replace(/\/$/, '')}${path}`;
  return path;
}

async function readJsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export type ParentDashboard = {
  children: Array<{
    childUserId: string;
    status: string;
    highSignals: number;
    mediumSignals: number;
    recentThemes: string[];
  }>;
  alerts: Array<{
    childUserId: string;
    severity: string;
    message: string;
  }>;
  guidance: string[];
};

export async function linkChildUser(childUserId: string): Promise<void> {
  const res = await fetch(apiUrl('/api/parent/children/link'), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ childUserId }),
  });
  await readJsonOrThrow<{ link: unknown }>(res);
}

export async function fetchParentDashboard(): Promise<ParentDashboard> {
  const res = await fetch(apiUrl('/api/parent/dashboard'), { credentials: 'include' });
  return readJsonOrThrow<ParentDashboard>(res);
}

