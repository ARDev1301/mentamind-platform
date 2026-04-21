type VoiceTurn = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
};

type VoiceSummary = {
  turns: number;
  themes: string[];
  recommendation: string;
};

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

export async function getVoiceSession(): Promise<VoiceTurn[]> {
  const res = await fetch(apiUrl('/api/voice/session'), { credentials: 'include' });
  const data = await readJsonOrThrow<{ turns: VoiceTurn[] }>(res);
  return data.turns;
}

export async function sendVoiceTranscript(transcript: string): Promise<{ userTurn: VoiceTurn; assistantTurn: VoiceTurn; crisis: boolean }> {
  const res = await fetch(apiUrl('/api/voice/respond'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ transcript }),
  });
  return readJsonOrThrow<{ userTurn: VoiceTurn; assistantTurn: VoiceTurn; crisis: boolean }>(res);
}

export async function getVoiceSummary(): Promise<VoiceSummary> {
  const res = await fetch(apiUrl('/api/voice/summary'), { credentials: 'include' });
  const data = await readJsonOrThrow<{ summary: VoiceSummary }>(res);
  return data.summary;
}

