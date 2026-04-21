import { Link } from 'react-router-dom';
import { Check, MessageCircle, Users } from 'lucide-react';

const trustPoints = [
  'No account or email required for anonymous-style features',
  'A calm display name is generated locally—nothing like a social profile',
  'Data for this demo stays in your browser unless you add integrations later',
  'Crisis resources stay visible in the footer on every screen',
  'No third-party analytics in this build',
  'Screening copy is supportive—not a clinical label machine',
] as const;

export function HomePage() {
  return (
    <div className="space-y-0">
      <section className="py-12 lg:py-20">
        <div className="max-w-2xl">
          <h1 className="text-balance text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Anonymous mental health support.
            <span className="mt-2 block text-2xl font-normal text-muted-foreground sm:text-3xl lg:text-4xl">
              No sign-up. No tracking. Just help.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Share in a gentle safe-space board, run a private wellness check-in, breathe with a simple timer, and see
            your rhythm on one dashboard—built as a single <span className="font-medium text-foreground">React</span>{' '}
            application with the same quiet clarity as the original MentaMind forum concept.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/safe-space" className="btn-primary">
              <Users className="h-5 w-5" aria-hidden />
              Join safe space
            </Link>
            <Link to="/companion" className="btn-secondary">
              <MessageCircle className="h-5 w-5" aria-hidden />
              Talk to companion
            </Link>
            <Link to="/voice-therapist" className="btn-outline">
              Voice therapist
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-border py-12 lg:py-16">
        <div className="max-w-4xl">
          <h2 className="text-xl font-semibold text-foreground">How your privacy works</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Straight answers—not a marketing grid. This mirrors the tone of the anonymous forum experience.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {trustPoints.map((line) => (
              <li key={line} className="flex gap-3 text-sm text-foreground">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                </span>
                <span className="leading-relaxed text-muted-foreground">{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border py-12 lg:py-16">
        <h2 className="text-xl font-semibold text-foreground">Explore more</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Screening, mindful tools, organization pilots, and plans—each route is part of the same React app shell with
          the sidebar layout you are used to.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/screening" className="btn-outline">
            Wellness check-in
          </Link>
          <Link to="/mindful" className="btn-outline">
            Mindful tools
          </Link>
          <Link to="/dashboard" className="btn-outline">
            My wellness
          </Link>
          <Link to="/institutional" className="btn-outline">
            For organizations
          </Link>
        </div>
      </section>
    </div>
  );
}
