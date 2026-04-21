import { NavLink, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import {
  AlertTriangle,
  Building2,
  ClipboardList,
  CreditCard,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MessageCircle,
  PhoneCall,
  ShieldUser,
  Stethoscope,
  Sparkles,
  Users,
} from 'lucide-react';
import { logoutComplete } from '@/lib/authApi';
import { getSession } from '@/lib/session';

type Props = {
  onNavigate?: () => void;
};

export function Sidebar({ onNavigate }: Props) {
  const navigate = useNavigate();
  const session = getSession();
  const role = session?.role ?? 'USER';
  const items = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/safe-space', label: 'Safe space', icon: Users, end: false },
    { to: '/companion', label: 'Companion', icon: MessageCircle, end: false },
    { to: '/voice-therapist', label: 'Voice therapist', icon: PhoneCall, end: false },
    { to: '/therapy', label: 'Therapy', icon: Stethoscope, end: false },
    { to: '/screening', label: 'Check-in', icon: ClipboardList, end: false },
    { to: '/mindful', label: 'Mindful', icon: Sparkles, end: false },
    { to: '/dashboard', label: 'My wellness', icon: LayoutDashboard, end: false },
    ...(role === 'ADMIN' ? [{ to: '/admin', label: 'Admin', icon: AlertTriangle, end: false }] : []),
    ...((role === 'ADMIN' || role === 'INSTITUTIONAL')
      ? [{ to: '/institutional', label: 'Organizations', icon: Building2, end: false }]
      : []),
    ...((role === 'ADMIN' || role === 'PARENT') ? [{ to: '/parent', label: 'Parent panel', icon: ShieldUser, end: false }] : []),
    { to: '/pricing', label: 'Plans', icon: CreditCard, end: false },
    { to: '/resources', label: 'Resources', icon: LifeBuoy, end: false },
  ] as const;

  const handleLogout = async () => {
    await logoutComplete();
    onNavigate?.();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-full flex-col border-b border-sidebar-border bg-sidebar lg:border-b-0 lg:border-r">
      <div className="flex items-center gap-2 px-4 py-5">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
          M
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold text-sidebar-foreground">MentaMind</p>
          <p className="truncate text-xs text-muted-foreground">React wellness app</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 pb-4" aria-label="Primary">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) => clsx('sidebar-link', isActive && 'sidebar-link-active font-semibold')}
            >
              <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-sidebar-border px-4 py-4 text-xs text-muted-foreground">
        {session ? (
          <div className="mb-4 rounded-lg border border-border bg-background/80 px-3 py-2.5">
            <p className="truncate text-xs font-medium text-foreground" title={session.identity.name}>
              {session.identity.name} {session.identity.number}
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground" title={session.userId}>
              {session.userId.slice(0, 14)}…
            </p>
            <button
              type="button"
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-background py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
              onClick={handleLogout}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden />
              Sign out
            </button>
          </div>
        ) : null}
        <p className="flex items-start gap-2">
          <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
          <span>
            Anonymous-style features store data in your browser for this demo—no accounts required for the safe space
            board.
          </span>
        </p>
      </div>
    </div>
  );
}
