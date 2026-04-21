import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { hasConsent } from '@/lib/consent';

export function RequireConsent() {
  const location = useLocation();
  if (!hasConsent()) {
    return <Navigate to="/welcome" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
