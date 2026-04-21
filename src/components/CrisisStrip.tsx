import { Phone } from 'lucide-react';
import { helplinesIndia } from '@/lib/crisis';

export function CrisisStrip() {
  return (
    <aside
      className="border-t border-amber-200/80 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-50"
      aria-label="Crisis support shortcuts"
    >
      <div className="container mx-auto flex max-w-5xl flex-col gap-2 px-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-medium text-foreground dark:text-amber-50">
          If you are in immediate danger, contact local emergency services. Crisis lines (India):
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {helplinesIndia.map((h) => (
            <li key={h.number}>
              <a
                className="inline-flex items-center gap-1 font-semibold text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary dark:text-amber-100 dark:decoration-amber-200/40"
                href={`tel:${h.number.replace(/\D/g, '')}`}
              >
                <Phone className="h-4 w-4 shrink-0" aria-hidden />
                {h.name}: {h.number}
              </a>
              <span className="ml-1 text-muted-foreground dark:text-amber-100/85">({h.note})</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
