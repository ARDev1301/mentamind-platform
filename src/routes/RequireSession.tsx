import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { isLoggedIn } from '@/lib/session';

/**
 * Anonymous “login”: a lightweight session object in localStorage, similar in spirit to the legacy forum
 * (no email/password—just establishing that this browser is actively using the app).
 */
export function RequireSession() {
  const location = useLocation();
  if (!isLoggedIn()) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/login" replace state={{ from: from === '/login' ? '/' : from }} />;
  }
  return <Outlet />;
}
