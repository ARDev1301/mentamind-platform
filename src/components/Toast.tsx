import { useEffect } from 'react';
import clsx from 'clsx';

type Props = {
  message: string | null;
  onDone: () => void;
  variant?: 'success' | 'neutral';
};

export function Toast({ message, onDone, variant = 'neutral' }: Props) {
  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(t);
  }, [message, onDone]);

  if (!message) return null;

  return (
    <div
      role="status"
      className={clsx(
        'fixed bottom-6 left-1/2 z-50 max-w-md -translate-x-1/2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg',
        variant === 'success'
          ? 'bg-emerald-700 text-white'
          : 'bg-foreground text-background',
      )}
    >
      {message}
    </div>
  );
}
