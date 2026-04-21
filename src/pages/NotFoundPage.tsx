import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-20 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">404</p>
      <h1 className="mt-2 text-3xl font-bold text-foreground">We could not find that page</h1>
      <p className="mt-3 text-muted-foreground">The route may have moved as the platform evolves.</p>
      <Link to="/" className="btn-primary mt-8 inline-flex">
        Back home
      </Link>
    </div>
  );
}
