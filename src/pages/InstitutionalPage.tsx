import { useEffect, useState, type FormEvent } from 'react';
import { Building2, ClipboardCheck, LineChart, Shield } from 'lucide-react';
import { Toast } from '@/components/Toast';
import {
  createInstitutionalLead,
  exportInstitutionalAnalyticsCsv,
  fetchInstitutionalAnalytics,
  type InstitutionalAnalytics,
} from '@/lib/institutionalApi';

const pillars = [
  {
    title: 'Governance & privacy',
    body: 'Role-based access, audit-friendly exports, and clear consent flows for students or employees.',
    icon: Shield,
  },
  {
    title: 'Population insights',
    body: 'Aggregate wellness signals—never shaming individuals—with filters that respect local regulation.',
    icon: LineChart,
  },
  {
    title: 'Operational readiness',
    body: 'Onboarding pathways, crisis escalation playbooks, and integrations with your existing HR or student systems.',
    icon: ClipboardCheck,
  },
] as const;

export function InstitutionalPage() {
  const [org, setOrg] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<InstitutionalAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const data = await fetchInstitutionalAnalytics();
      setAnalytics(data);
    } catch {
      setToast('Institutional analytics unavailable. Start the API server and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAnalytics();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!org.trim() || !email.trim()) {
      setToast('Organization and work email are required.');
      return;
    }
    setSubmitting(true);
    try {
      await createInstitutionalLead({ organization: org.trim(), email: email.trim(), message: message.trim() });
      setOrg('');
      setEmail('');
      setMessage('');
      setToast('Pilot request received. Analytics updated.');
      await loadAnalytics();
    } catch {
      setToast('Pilot request failed. Check API availability and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-12">
      <Toast message={toast} onDone={() => setToast(null)} />
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Institutional program</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Bring MentaMind to your campus or workplace</h1>
        <p className="mt-3 text-muted-foreground">
          Pair anonymous-safe community patterns, guided screening, and mindful skill-building with the oversight and
          reporting your compliance team expects.
        </p>
        <button
          type="button"
          className="btn-outline mt-4"
          onClick={async () => {
            try {
              const blob = await exportInstitutionalAnalyticsCsv();
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'institutional-analytics.csv';
              document.body.appendChild(a);
              a.click();
              a.remove();
              URL.revokeObjectURL(url);
            } catch {
              setToast('Could not export analytics CSV.');
            }
          }}
        >
          Export analytics CSV
        </button>
      </header>

      <ul className="grid gap-4 md:grid-cols-3">
        {pillars.map((p) => {
          const Icon = p.icon;
          return (
            <li key={p.title} className="card-pad">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="h-5 w-5" aria-hidden />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-foreground">{p.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{p.body}</p>
            </li>
          );
        })}
      </ul>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: 'Population signals', value: analytics?.kpis.populationSignals ?? 0 },
          { label: 'High-risk alerts', value: analytics?.kpis.highRiskAlerts ?? 0 },
          { label: 'Dropout-risk alerts', value: analytics?.kpis.dropoutRiskAlerts ?? 0 },
          { label: 'Leads (30d)', value: analytics?.kpis.leadCount30d ?? 0 },
          { label: 'Engagement index', value: `${analytics?.kpis.engagementIndex ?? 0}/100` },
        ].map((kpi) => (
          <div key={kpi.label} className="card-pad">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{kpi.label}</p>
            <p className="mt-2 text-2xl font-bold text-foreground">{kpi.value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="card-pad">
          <h2 className="text-lg font-semibold text-foreground">Stress heatmap (last 7 days)</h2>
          {loading ? (
            <p className="mt-3 text-sm text-muted-foreground">Loading institutional analytics...</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="px-2 py-2 text-left">Segment</th>
                    <th className="px-2 py-2 text-right">Mon</th>
                    <th className="px-2 py-2 text-right">Tue</th>
                    <th className="px-2 py-2 text-right">Wed</th>
                    <th className="px-2 py-2 text-right">Thu</th>
                    <th className="px-2 py-2 text-right">Fri</th>
                    <th className="px-2 py-2 text-right">Sat</th>
                    <th className="px-2 py-2 text-right">Sun</th>
                  </tr>
                </thead>
                <tbody>
                  {(analytics?.stressHeatmap ?? []).map((row) => (
                    <tr key={row.segment} className="border-b border-border/70">
                      <td className="px-2 py-2 font-medium text-foreground">{row.segment}</td>
                      <td className="px-2 py-2 text-right text-muted-foreground">{row.mon}</td>
                      <td className="px-2 py-2 text-right text-muted-foreground">{row.tue}</td>
                      <td className="px-2 py-2 text-right text-muted-foreground">{row.wed}</td>
                      <td className="px-2 py-2 text-right text-muted-foreground">{row.thu}</td>
                      <td className="px-2 py-2 text-right text-muted-foreground">{row.fri}</td>
                      <td className="px-2 py-2 text-right text-muted-foreground">{row.sat}</td>
                      <td className="px-2 py-2 text-right text-muted-foreground">{row.sun}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <aside className="space-y-4">
          <div className="card-pad">
            <h3 className="text-base font-semibold text-foreground">Risk distribution</h3>
            <ul className="mt-3 space-y-2">
              {(analytics?.riskBands ?? []).map((band) => (
                <li key={band.label} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <span className="text-sm text-muted-foreground">{band.label}</span>
                  <span className="text-sm font-semibold text-foreground">{band.count}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card-pad">
            <h3 className="text-base font-semibold text-foreground">Recent pilot leads</h3>
            {(analytics?.recentLeads?.length ?? 0) === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No recent leads.</p>
            ) : (
              <ul className="mt-2 space-y-2 text-sm">
                {(analytics?.recentLeads ?? []).map((lead) => (
                  <li key={lead.id} className="rounded-lg border border-border px-3 py-2">
                    <p className="font-medium text-foreground">{lead.organization}</p>
                    <p className="text-xs text-muted-foreground">{lead.email}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card-pad">
            <h3 className="text-base font-semibold text-foreground">Cohort breakdown</h3>
            <ul className="mt-3 space-y-2">
              {(analytics?.cohortBreakdown ?? []).map((cohort) => (
                <li key={cohort.segment} className="rounded-lg border border-border px-3 py-2 text-sm">
                  <p className="font-semibold text-foreground">{cohort.segment}</p>
                  <p className="text-xs text-muted-foreground">
                    Users: {cohort.users} · High risk: {cohort.highRisk} · Engagement: {cohort.engagement}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </section>

      <section className="card-pad">
        <h2 className="text-lg font-semibold text-foreground">Stress trend (14d)</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="px-2 py-2 text-left">Date</th>
                <th className="px-2 py-2 text-right">Signals</th>
              </tr>
            </thead>
            <tbody>
              {(analytics?.dailyTrend ?? []).map((row) => (
                <tr key={row.date} className="border-b border-border/70">
                  <td className="px-2 py-2 text-foreground">{row.date}</td>
                  <td className="px-2 py-2 text-right text-muted-foreground">{row.stressSignals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card-pad border-primary/15 bg-gradient-to-br from-primary/5 to-background">
          <div className="flex items-center gap-3">
            <Building2 className="h-8 w-8 text-primary" aria-hidden />
            <h2 className="text-xl font-semibold text-foreground">Pilot request</h2>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Leads are now submitted through backend APIs and reflected in analytics.
          </p>
          <form className="mt-6 space-y-4" onSubmit={submit}>
            <div>
              <label className="text-sm font-semibold text-foreground" htmlFor="org">
                Organization
              </label>
              <input
                id="org"
                value={org}
                onChange={(e) => setOrg(e.target.value)}
                className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                autoComplete="organization"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-foreground" htmlFor="email">
                Work email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                autoComplete="email"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-foreground" htmlFor="msg">
                What are you solving?
              </label>
              <textarea
                id="msg"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <button type="submit" className="btn-primary w-full">
              {submitting ? 'Submitting...' : 'Submit pilot request'}
            </button>
          </form>
        </div>
        <aside className="card-pad border-dashed text-sm text-muted-foreground">
          <h3 className="text-base font-semibold text-foreground">Upsell storyboard</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>Start with Safe Space + crisis visibility for a single cohort.</li>
            <li>Add guided screening cycles with anonymized dashboards for leadership.</li>
            <li>Layer mindful micro-skills and manager nudges once trust is established.</li>
          </ul>
        </aside>
      </section>
    </div>
  );
}
