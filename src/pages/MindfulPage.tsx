import { useEffect, useMemo, useState } from 'react';
import { keys, readJson, writeJson } from '@/lib/storage';
import type { JournalEntry } from '@/types/domain';

const PHASES = ['Inhale', 'Hold', 'Exhale', 'Hold'] as const;
const DURATION = 4;

export function MindfulPage() {
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [tick, setTick] = useState(DURATION);
  const [entries, setEntries] = useState<JournalEntry[]>(() => readJson<JournalEntry[]>(keys.journal, []));
  const [draft, setDraft] = useState('');

  useEffect(() => {
    writeJson(keys.journal, entries);
  }, [entries]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTick((t) => {
        if (t > 1) return t - 1;
        setPhaseIdx((p) => {
          const next = (p + 1) % PHASES.length;
          if (next === 0) {
            const sessions = readJson<number>(keys.breathingSessions, 0);
            writeJson(keys.breathingSessions, sessions + 1);
          }
          return next;
        });
        return DURATION;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const scale = useMemo(() => {
    const phase = PHASES[phaseIdx]!;
    if (phase === 'Inhale') return 0.85 + (1 - tick / DURATION) * 0.15;
    if (phase === 'Hold' && phaseIdx === 1) return 1;
    if (phase === 'Exhale') return 1 - (1 - tick / DURATION) * 0.2;
    return 0.85;
  }, [phaseIdx, tick]);

  const addEntry = () => {
    const text = draft.trim();
    if (!text) return;
    const entry: JournalEntry = {
      id: crypto.randomUUID(),
      text,
      createdAt: new Date().toISOString(),
    };
    setEntries([entry, ...entries]);
    setDraft('');
  };

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section className="space-y-4">
        <header>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Mindful breathing</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Box breathing: four seconds in, four hold, four out, four hold. Pause anytime.
          </p>
        </header>
        <div className="card-pad flex flex-col items-center">
          <div
            className="grid h-44 w-44 place-items-center rounded-full bg-gradient-to-br from-primary/25 to-primary text-primary-foreground shadow-inner transition-transform duration-700 ease-in-out"
            style={{ transform: `scale(${scale})` }}
            aria-live="polite"
          >
            <div className="text-center">
              <p className="text-sm font-semibold uppercase tracking-wide opacity-90">{PHASES[phaseIdx]}</p>
              <p className="text-3xl font-bold">{tick}</p>
            </div>
          </div>
          <div className="mt-6 flex gap-2">
            <button
              type="button"
              className="btn-primary px-4"
              onClick={() => {
                setRunning((r) => !r);
                setTick(DURATION);
              }}
            >
              {running ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              className="btn-outline px-4"
              onClick={() => {
                setRunning(false);
                setPhaseIdx(0);
                setTick(DURATION);
              }}
            >
              Reset
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <header>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Reflection journal</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Private notes stored in your browser. Export is not included in this build.
          </p>
        </header>
        <div className="card-pad">
          <label htmlFor="journal" className="text-sm font-semibold text-foreground">
            Today I noticed…
          </label>
          <textarea
            id="journal"
            rows={4}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button type="button" onClick={addEntry} className="btn-secondary mt-3">
            Save entry
          </button>
        </div>
        <ul className="space-y-3">
          {entries.length === 0 ? (
            <li className="text-sm text-muted-foreground">No entries yet.</li>
          ) : (
            entries.map((e) => (
              <li key={e.id} className="card-pad text-sm">
                <p className="whitespace-pre-wrap text-foreground">{e.text}</p>
                <p className="mt-2 text-xs text-muted-foreground">{new Date(e.createdAt).toLocaleString()}</p>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
