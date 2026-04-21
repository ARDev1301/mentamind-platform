import { ExternalLink, Phone } from 'lucide-react';
import { helplinesIndia } from '@/lib/crisis';

const links = [
  { href: 'https://www.who.int/teams/mental-health-and-substance-use', label: 'WHO mental health overview' },
  { href: 'https://www.mind.org.uk/information-support/', label: 'Mind (UK) information hub' },
] as const;

export function ResourcesPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Crisis &amp; resources</h1>
        <p className="mt-2 text-muted-foreground">
          MentaMind is not an emergency service. If you or someone else is in immediate danger, call your local
          emergency number now.
        </p>
      </header>

      <section className="card-pad border-amber-200/80 bg-amber-50 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-50">
        <h2 className="text-lg font-semibold text-foreground dark:text-amber-50">India helplines</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {helplinesIndia.map((h) => (
            <li key={h.number} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-foreground dark:text-amber-50">{h.name}</p>
                <p className="text-muted-foreground dark:text-amber-100/80">{h.note}</p>
              </div>
              <a
                className="inline-flex items-center gap-2 rounded-xl bg-amber-900 px-3 py-2 text-sm font-semibold text-white hover:bg-amber-800 dark:bg-amber-300 dark:text-amber-950 dark:hover:bg-amber-200"
                href={`tel:${h.number.replace(/\D/g, '')}`}
              >
                <Phone className="h-4 w-4" aria-hidden />
                {h.number}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-foreground">Trusted reading</h2>
        <ul className="mt-3 space-y-2">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                {l.label}
                <ExternalLink className="h-4 w-4" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
