import { useState } from 'react';
import { Check } from 'lucide-react';
import { Toast } from '@/components/Toast';
import clsx from 'clsx';

const tiers = [
  {
    name: 'Solo',
    price: 'Free',
    blurb: 'For individuals exploring the essentials.',
    features: ['Safe space board', 'Companion sessions', 'Weekly check-in', 'Mindful tools', 'Local-only storage'],
    cta: 'Current plan',
    highlighted: false,
  },
  {
    name: 'Plus',
    price: '₹499 / mo',
    blurb: 'Deeper analytics and exports for people who want continuity.',
    features: [
      'Everything in Solo',
      'Extended dashboard history',
      'CSV export of journal & mood (demo)',
      'Priority prompts in companion',
    ],
    cta: 'Choose Plus',
    highlighted: true,
  },
  {
    name: 'Organization',
    price: 'Talk to us',
    blurb: 'For teams that need policy, SSO, and reporting.',
    features: ['Dedicated success partner', 'Population insights', 'Crisis workflows', 'Custom integrations'],
    cta: 'Book a walkthrough',
    highlighted: false,
  },
] as const;

export function PricingPage() {
  const [toast, setToast] = useState<string | null>(null);

  return (
    <div className="space-y-10">
      <Toast message={toast} onDone={() => setToast(null)} />
      <header className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Plans that scale with trust</h1>
        <p className="mt-3 text-muted-foreground">
          Pricing mirrors the upsell journey: start free, upgrade for continuity, and graduate to institutional controls
          when you are ready.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        {tiers.map((tier) => (
          <article
            key={tier.name}
            className={clsx(
              'card flex flex-col p-6',
              tier.highlighted && 'border-primary ring-2 ring-primary/20 shadow-md',
            )}
          >
            <h2 className="text-lg font-semibold text-foreground">{tier.name}</h2>
            <p className="mt-2 text-3xl font-bold text-primary">{tier.price}</p>
            <p className="mt-2 text-sm text-muted-foreground">{tier.blurb}</p>
            <ul className="mt-6 flex-1 space-y-2 text-sm text-muted-foreground">
              {tier.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span className="text-foreground">{f}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className={clsx('mt-8 w-full rounded-xl px-4 py-2.5 text-sm font-semibold', tier.highlighted ? 'btn-primary' : 'btn-outline')}
              onClick={() => setToast(`${tier.name} selected — checkout is not wired in this demo build.`)}
            >
              {tier.cta}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
