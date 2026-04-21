import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { acceptConsent } from '@/lib/consent';
import { helplinesIndia } from '@/lib/crisis';
import { Phone } from 'lucide-react';

export function WelcomePage() {
  const [agreed, setAgreed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const onContinue = () => {
    if (!agreed) return;
    acceptConsent();
    navigate(from && from !== '/welcome' ? from : '/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-muted/40 px-4 py-12">
      <div className="mx-auto max-w-xl space-y-8">
        <header className="text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground shadow-sm">
            M
          </div>
          <h1 className="text-balance text-3xl font-bold tracking-tight text-foreground">Welcome to MentaMind</h1>
          <p className="mt-3 text-muted-foreground">
            A calm React experience for community, check-ins, mindful tools, and your private wellness overview—stored
            on this device for this demo.
          </p>
        </header>

        <section className="card-pad text-left">
          <h2 className="text-lg font-semibold text-foreground">Before you continue</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            <li>This experience is educational and supportive, not medical advice or crisis monitoring.</li>
            <li>Posts and journal entries you create here are saved in your browser for this demo product.</li>
            <li>If you are unsafe, use emergency services or a crisis line—see numbers below.</li>
          </ul>
          <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm text-foreground">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-input text-primary focus:ring-ring"
            />
            <span>I understand and agree to use MentaMind for wellness purposes only.</span>
          </label>
          <button type="button" disabled={!agreed} className="btn-primary mt-6 w-full disabled:opacity-40" onClick={onContinue}>
            Enter MentaMind
          </button>
        </section>

        <section className="card-pad border-amber-200/80 bg-amber-50 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-50">
          <h2 className="font-semibold text-foreground dark:text-amber-50">Crisis support (India)</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {helplinesIndia.map((h) => (
              <li key={h.number}>
                <a
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline dark:text-amber-100"
                  href={`tel:${h.number.replace(/\D/g, '')}`}
                >
                  <Phone className="h-4 w-4" aria-hidden />
                  {h.name}: {h.number}
                </a>
                <span className="text-muted-foreground dark:text-amber-100/80"> — {h.note}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
