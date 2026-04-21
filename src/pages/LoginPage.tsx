import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Key,
  RefreshCw,
  Shield,
  Sparkles,
} from 'lucide-react';
import { generateIdentity, generateRecoveryPhrase, type ForumIdentity } from '@/lib/login-identity';
import { loginWithPhraseAndSync } from '@/lib/authApi';
import { isLoggedIn } from '@/lib/session';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [identity, setIdentity] = useState<ForumIdentity>({ name: '', number: '' });
  const [recoveryPhrase, setRecoveryPhrase] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isLoggedIn()) {
      navigate(from && from !== '/login' ? from : '/', { replace: true });
    }
  }, [from, navigate]);

  const regenerateIdentity = useCallback(() => {
    setIdentity(generateIdentity());
    setRecoveryPhrase(generateRecoveryPhrase());
    setCopied(false);
  }, []);

  useEffect(() => {
    regenerateIdentity();
  }, [regenerateIdentity]);

  const copyToClipboard = async () => {
    const text = recoveryPhrase.join(' ');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleContinue = async () => {
    setIsLoading(true);
    try {
      await loginWithPhraseAndSync(recoveryPhrase, identity);
      navigate(from && from !== '/login' ? from : '/', { replace: true });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-1/4 top-1/4 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-accent/10 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="glass-login-card p-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400"
          >
            <Shield className="h-4 w-4" aria-hidden />
            Encrypted &amp; Private
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            <h1 className="mb-2 text-2xl font-bold text-foreground">Welcome to your safe space</h1>
            <p className="mb-8 text-sm text-muted-foreground">
              We&apos;ve created a secure, anonymous identity for you.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.25, type: 'spring' }}
            className="mb-4 flex justify-center"
          >
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/20 via-accent/20 to-emerald-500/20">
              <Sparkles className="h-10 w-10 text-primary" aria-hidden />
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mb-4">
            <h2 className="text-xl font-semibold text-foreground">
              {identity.name}{' '}
              <span className="text-muted-foreground">{identity.number}</span>
            </h2>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="mb-6">
            <button
              type="button"
              onClick={regenerateIdentity}
              className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary/50"
            >
              <RefreshCw className="h-4 w-4" aria-hidden />
              Regenerate
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-6 rounded-xl bg-secondary/30 p-4 text-left"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recovery Key</span>
              <button
                type="button"
                onClick={copyToClipboard}
                className="inline-flex items-center gap-1.5 text-sm text-primary transition-colors hover:text-primary/80"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden />
                    Copy
                  </>
                )}
              </button>
            </div>

            <div className="rounded-lg bg-background/50 p-3 font-mono text-sm leading-relaxed text-foreground">
              {recoveryPhrase.slice(0, 6).join(' ')}
              <br />
              {recoveryPhrase.slice(6, 12).join(' ')}
            </div>

            <div className="mt-3 flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>Save this phrase. It is the only way to recover your account and history.</span>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
            <button type="button" disabled={isLoading} className="btn-login-continue" onClick={handleContinue}>
              Continue to the Space
              <ArrowRight className="h-5 w-5" aria-hidden />
            </button>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground"
          >
            <Shield className="h-3 w-3" aria-hidden />
            No personal data is linked to this session.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55 }}
            className="mt-6 border-t border-border pt-4"
          >
            <button
              type="button"
              onClick={() => setShowRecovery(true)}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Returning user? <span className="text-primary hover:underline">I have a key</span>
            </button>
          </motion.div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showRecovery ? (
          <RecoveryModal
            onClose={() => setShowRecovery(false)}
            onRecovered={() => {
              setShowRecovery(false);
              navigate(from && from !== '/login' ? from : '/', { replace: true });
            }}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function RecoveryModal({ onClose, onRecovered }: { onClose: () => void; onRecovered: () => void }) {
  const [phrase, setPhrase] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRecover = async () => {
    const words = phrase.trim().split(/\s+/).filter(Boolean);
    if (words.length !== 12) {
      setError('Please enter all 12 words of your recovery phrase.');
      return;
    }

    setIsLoading(true);
    try {
      const newIdentity = generateIdentity();
      await loginWithPhraseAndSync(words, newIdentity);
      onRecovered();
    } catch (e) {
      console.error(e);
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div className="glass-login-card p-6 text-left">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Key className="h-5 w-5 text-primary" aria-hidden />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Recover Your Account</h3>
              <p className="text-sm text-muted-foreground">Enter your 12-word recovery phrase</p>
            </div>
          </div>

          <textarea
            value={phrase}
            onChange={(e) => {
              setPhrase(e.target.value);
              setError('');
            }}
            placeholder="ocean galaxy mountain river silence forest..."
            rows={4}
            className="h-28 w-full resize-none rounded-lg border border-border bg-secondary/50 p-3 font-mono text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
          />

          {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}

          <div className="mt-4 flex gap-3">
            <button type="button" className="btn-ghost flex-1 rounded-xl border border-border py-2.5" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              disabled={isLoading}
              className="btn-primary flex-1 rounded-xl py-2.5"
              onClick={handleRecover}
            >
              Recover
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
