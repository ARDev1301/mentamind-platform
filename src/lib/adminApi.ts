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

export type AdminOverview = {
  stats: {
    openModerationFlags: number;
    openCrisisAlerts: number;
    highRiskSignals24h: number;
  };
  moderationQueue: Array<{
    id: string;
    postId: string;
    reason: string;
    createdAt: string;
    reporter: string;
    excerpt: string;
    status: string;
  }>;
  crisisQueue: Array<{
    id: string;
    userId: string;
    source: string;
    createdAt: string;
    status: string;
    excerpt: string;
  }>;
};

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const res = await fetch(apiUrl('/api/admin/overview'), { credentials: 'include' });
  return readJsonOrThrow<AdminOverview>(res);
}

export async function resolveModerationFlag(id: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/admin/flags/${id}/resolve`), { method: 'POST', credentials: 'include' });
  await readJsonOrThrow<{ ok: true }>(res);
}

export async function resolveCrisisAlert(id: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/admin/crisis/${id}/resolve`), { method: 'POST', credentials: 'include' });
  await readJsonOrThrow<{ ok: true }>(res);
}

