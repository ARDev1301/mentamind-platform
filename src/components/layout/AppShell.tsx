import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, Moon, SunMedium, X } from 'lucide-react';
import clsx from 'clsx';
import { CrisisStrip } from '@/components/CrisisStrip';
import { Sidebar } from '@/components/layout/Sidebar';
import { keys, readString, writeString } from '@/lib/storage';

function applyTheme(mode: 'light' | 'dark') {
  const root = document.documentElement;
  if (mode === 'dark') root.classList.add('dark');
  else root.classList.remove('dark');
}

export function AppShell() {
  const [mobileNav, setMobileNav] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    readString(keys.theme, 'light') === 'dark' ? 'dark' : 'light',
  );
  const location = useLocation();

  useEffect(() => {
    applyTheme(theme);
    writeString(keys.theme, theme);
  }, [theme]);

  useEffect(() => {
    setMobileNav(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileNav) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileNav]);

  return (
    <div className="flex min-h-screen w-full bg-background">
      {mobileNav ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileNav(false)}
        />
      ) : null}

      <aside
        id="app-sidebar"
        className={clsx(
          'fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-sidebar-border bg-sidebar transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:z-0 lg:flex lg:h-screen lg:shrink-0 lg:translate-x-0',
          mobileNav ? 'translate-x-0 shadow-xl' : '-translate-x-full lg:translate-x-0',
        )}
        aria-label="Sidebar"
      >
        <Sidebar onNavigate={() => setMobileNav(false)} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:px-6">
          <button
            type="button"
            className="btn-ghost rounded-lg px-2 py-2 lg:hidden"
            aria-expanded={mobileNav}
            aria-controls="app-sidebar"
            onClick={() => setMobileNav((v) => !v)}
          >
            {mobileNav ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            <span className="sr-only">{mobileNav ? 'Close menu' : 'Open menu'}</span>
          </button>
          <div className="min-w-0 lg:hidden">
            <p className="truncate text-sm font-semibold text-foreground">MentaMind</p>
            <p className="truncate text-xs text-muted-foreground">Vite + React</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-xs text-muted-foreground md:inline">React 19 · TypeScript</span>
            <button
              type="button"
              className="btn-outline rounded-lg px-3 py-2"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <SunMedium className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main id="main" className="flex-1">
          <div className="container mx-auto max-w-5xl px-6 py-10 lg:py-14">
            <Outlet />
          </div>
        </main>

        <footer className="border-t border-border bg-muted/30 py-8 text-sm text-muted-foreground">
          <div className="container mx-auto flex max-w-5xl flex-col gap-4 px-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl leading-relaxed">
              MentaMind is a wellness companion experience. It does not replace emergency care, diagnosis, or treatment
              from licensed professionals. This interface is a <span className="font-medium text-foreground">React</span>{' '}
              single-page application (Vite + React Router).
            </p>
            <NavLink to="/resources" className="shrink-0 font-semibold text-primary hover:underline">
              Crisis &amp; resources
            </NavLink>
          </div>
        </footer>

        <CrisisStrip />
      </div>
    </div>
  );
}
