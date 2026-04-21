import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getSession } from '@/lib/session';

type Role = 'USER' | 'ADMIN' | 'INSTITUTIONAL' | 'PARENT';

type Props = {
  allow: Role[];
};

export function RequireRole({ allow }: Props) {
  const location = useLocation();
  const session = getSession();
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!allow.includes(session.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}

