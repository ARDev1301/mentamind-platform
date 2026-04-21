import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { keys, readJson, writeJson } from '@/lib/storage';
import type { CommunityPost, MoodEntry, ScreeningHistoryItem } from '@/types/domain';

function lastNDates(n: number): string[] {
  const out: string[] = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d);
    x.setDate(d.getDate() - i);
    out.push(x.toISOString().slice(0, 10));
  }
  return out;
}

export function DashboardPage() {
  const [moods, setMoods] = useState<MoodEntry[]>(() => readJson<MoodEntry[]>(keys.mood, []));
  const screenings = readJson<ScreeningHistoryItem[]>(keys.screeningHistory, []);
  const posts = readJson<CommunityPost[]>(keys.posts, []);
  const journal = readJson<unknown[]>(keys.journal, []);
  const breaths = readJson<number>(keys.breathingSessions, 0);

  const chartData = useMemo(() => {
    const days = lastNDates(7);
    const map = new Map(moods.map((m) => [m.date, m.value]));
    return days.map((date) => ({
      date,
      mood: map.get(date) ?? null,
    }));
  }, [moods]);

  const logMood = (value: number) => {
    const today = new Date().toISOString().slice(0, 10);
    const next = [...moods.filter((m) => m.date !== today), { date: today, value }];
    setMoods(next);
    writeJson(keys.mood, next);
  };

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">My wellness</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          A lightweight dashboard that aggregates what you do inside MentaMind on this device—mood, check-ins, breathing,
          journaling, and community posts.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Check-ins logged', value: screenings.length },
          { label: 'Breathing sessions', value: breaths },
          { label: 'Journal entries', value: journal.length },
          { label: 'Community posts', value: posts.length },
        ].map((s) => (
          <div key={s.label} className="card-pad">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{s.label}</p>
            <p className="mt-2 text-3xl font-semibold text-foreground">{s.value}</p>
          </div>
        ))}
      </section>

      <section className="card-pad">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Mood this week</h2>
            <p className="text-sm text-muted-foreground">Tap a face once per day—1 low, 5 buoyant.</p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Log mood">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => logMood(n)}
                className="rounded-xl border border-border bg-background px-3 py-2 text-lg transition-colors hover:border-primary hover:bg-primary/10"
                aria-label={`Log mood ${n} of 5`}
              >
                {n === 1 ? '😔' : n === 2 ? '😐' : n === 3 ? '🙂' : n === 4 ? '😊' : '🌟'}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} stroke="hsl(var(--border))" />
              <YAxis
                domain={[0, 5]}
                ticks={[1, 2, 3, 4, 5]}
                width={28}
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                stroke="hsl(var(--border))"
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  borderColor: 'hsl(var(--border))',
                  background: 'hsl(var(--card))',
                  color: 'hsl(var(--card-foreground))',
                }}
                formatter={(value) => [
                  value === null || value === undefined ? 'No log' : String(value),
                  'Mood',
                ]}
              />
              <Area type="monotone" dataKey="mood" stroke="hsl(var(--primary))" fill="url(#moodFill)" connectNulls />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card-pad">
        <h2 className="text-lg font-semibold text-foreground">Recent check-ins</h2>
        {screenings.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Complete a screening to see history here.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border text-sm">
            {screenings.slice(0, 5).map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2">
                <span className="text-muted-foreground">{new Date(s.createdAt).toLocaleString()}</span>
                <span className="font-semibold text-foreground">
                  {(s.testTitle ?? 'Check-in')} · Score {s.score} · {s.band}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
