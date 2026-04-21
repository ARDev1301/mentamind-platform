import type { InstitutionalLead } from '@/types/domain';

type RiskBand = { label: string; count: number; tone: 'high' | 'medium' | 'low' };
type HeatRow = { segment: string; mon: number; tue: number; wed: number; thu: number; fri: number; sat: number; sun: number };

export type InstitutionalAnalytics = {
  kpis: {
    populationSignals: number;
    highRiskAlerts: number;
    dropoutRiskAlerts: number;
    leadCount30d: number;
    engagementIndex: number;
  };
  riskBands: RiskBand[];
  stressHeatmap: HeatRow[];
  dailyTrend: Array<{ date: string; stressSignals: number }>;
  cohortBreakdown: Array<{ segment: string; users: number; highRisk: number; engagement: number }>;
  recentLeads: InstitutionalLead[];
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

export async function fetchInstitutionalAnalytics(): Promise<InstitutionalAnalytics> {
  const res = await fetch(apiUrl('/api/institutional/analytics'), { credentials: 'include' });
  return readJsonOrThrow<InstitutionalAnalytics>(res);
}

export async function createInstitutionalLead(payload: {
  organization: string;
  email: string;
  message: string;
}): Promise<InstitutionalLead> {
  const res = await fetch(apiUrl('/api/institutional/leads'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await readJsonOrThrow<{ lead: InstitutionalLead }>(res);
  return data.lead;
}

export async function exportInstitutionalAnalyticsCsv(): Promise<Blob> {
  const res = await fetch(apiUrl('/api/institutional/analytics/export'), { credentials: 'include' });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.blob();
}

