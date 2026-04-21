import { useEffect, useState } from 'react';
import { AlertTriangle, Flag } from 'lucide-react';
import { Toast } from '@/components/Toast';
import { fetchAdminOverview, resolveCrisisAlert, resolveModerationFlag, type AdminOverview } from '@/lib/adminApi';

export function AdminPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const next = await fetchAdminOverview();
      setData(next);
    } catch {
      setToast('Admin API unavailable. Start the server and refresh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const onResolveFlag = async (id: string) => {
    setBusy(id);
    try {
      await resolveModerationFlag(id);
      setToast('Moderation flag resolved.');
      await load();
    } catch {
      setToast('Could not resolve flag.');
    } finally {
      setBusy(null);
    }
  };

  const onResolveCrisis = async (id: string) => {
    setBusy(id);
    try {
      await resolveCrisisAlert(id);
      setToast('Crisis alert marked reviewed.');
      await load();
    } catch {
      setToast('Could not resolve crisis alert.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-8">
      <Toast message={toast} onDone={() => setToast(null)} />
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Admin console</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Moderation & crisis queue</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Review flagged community content and companion crisis alerts in one operational dashboard.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Open moderation flags', value: data?.stats.openModerationFlags ?? 0, icon: Flag },
          { label: 'Open crisis alerts', value: data?.stats.openCrisisAlerts ?? 0, icon: AlertTriangle },
          { label: 'High-risk signals (24h)', value: data?.stats.highRiskSignals24h ?? 0, icon: AlertTriangle },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="card-pad">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Icon className="h-4 w-4" aria-hidden />
              </div>
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{kpi.label}</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{kpi.value}</p>
            </div>
          );
        })}
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div className="card-pad">
          <h2 className="text-lg font-semibold text-foreground">Moderation queue</h2>
          {loading ? (
            <p className="mt-3 text-sm text-muted-foreground">Loading moderation queue...</p>
          ) : (data?.moderationQueue.length ?? 0) === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No open moderation flags.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {(data?.moderationQueue ?? []).map((item) => (
                <li key={item.id} className="rounded-xl border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{item.reason}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Reporter: {item.reporter}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</p>
                    </div>
                    <button
                      type="button"
                      className="btn-outline px-3 py-1.5 text-xs"
                      disabled={busy === item.id}
                      onClick={() => void onResolveFlag(item.id)}
                    >
                      Resolve
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{item.excerpt}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card-pad">
          <h2 className="text-lg font-semibold text-foreground">Crisis queue</h2>
          {loading ? (
            <p className="mt-3 text-sm text-muted-foreground">Loading crisis alerts...</p>
          ) : (data?.crisisQueue.length ?? 0) === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No open crisis alerts.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {(data?.crisisQueue ?? []).map((item) => (
                <li key={item.id} className="rounded-xl border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">Companion alert</p>
                      <p className="mt-1 text-xs text-muted-foreground">User: {item.userId.slice(0, 10)}…</p>
                      <p className="mt-1 text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</p>
                    </div>
                    <button
                      type="button"
                      className="btn-outline px-3 py-1.5 text-xs"
                      disabled={busy === item.id}
                      onClick={() => void onResolveCrisis(item.id)}
                    >
                      Mark reviewed
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{item.excerpt}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

