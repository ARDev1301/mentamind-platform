import { useEffect, useState } from 'react';
import { Toast } from '@/components/Toast';
import { fetchParentDashboard, linkChildUser, type ParentDashboard } from '@/lib/parentApi';

export function ParentPage() {
  const [childUserId, setChildUserId] = useState('');
  const [data, setData] = useState<ParentDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const next = await fetchParentDashboard();
      setData(next);
    } catch {
      setToast('Parent panel unavailable. Ensure role is Parent/Admin and API is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const onLink = async () => {
    const id = childUserId.trim();
    if (!id) {
      setToast('Enter a child user ID first.');
      return;
    }
    setBusy(true);
    try {
      await linkChildUser(id);
      setChildUserId('');
      setToast('Child linked successfully.');
      await load();
    } catch {
      setToast('Could not link child.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <Toast message={toast} onDone={() => setToast(null)} />
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Parent panel</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          View child emotional trend summaries and receive high-risk alerts with supportive guidance.
        </p>
      </header>

      <section className="card-pad">
        <h2 className="text-base font-semibold text-foreground">Link child account</h2>
        <div className="mt-3 flex gap-2">
          <input
            value={childUserId}
            onChange={(e) => setChildUserId(e.target.value)}
            placeholder="Child anonymous user ID"
            className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
          <button type="button" className="btn-primary" onClick={onLink} disabled={busy}>
            {busy ? 'Linking...' : 'Link'}
          </button>
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div className="card-pad">
          <h2 className="text-base font-semibold text-foreground">Child summaries</h2>
          {loading ? (
            <p className="mt-2 text-sm text-muted-foreground">Loading dashboard...</p>
          ) : (data?.children.length ?? 0) === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No linked children yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {(data?.children ?? []).map((child) => (
                <li key={child.childUserId} className="rounded-lg border border-border p-3">
                  <p className="text-sm font-semibold text-foreground">{child.childUserId}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Status: {child.status} · High: {child.highSignals} · Medium: {child.mediumSignals}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">Themes: {child.recentThemes.join(', ') || 'none'}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card-pad">
          <h2 className="text-base font-semibold text-foreground">Alerts & guidance</h2>
          {(data?.alerts.length ?? 0) === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No active alerts.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {(data?.alerts ?? []).map((alert) => (
                <li key={`${alert.childUserId}-${alert.severity}`} className="rounded-lg border border-border p-3">
                  <p className="text-sm font-semibold text-foreground">{alert.childUserId}</p>
                  <p className="mt-1 text-xs text-amber-700">{alert.severity}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{alert.message}</p>
                </li>
              ))}
            </ul>
          )}
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {(data?.guidance ?? []).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

