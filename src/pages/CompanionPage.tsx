import { useEffect, useRef, useState } from 'react';
import { companionReply } from '@/lib/companionReplies';
import { getCompanionSummary, listCompanionSession, sendCompanionMessage } from '@/lib/companionApi';
import { keys, readJson, writeJson } from '@/lib/storage';
import type { ChatMessage } from '@/types/domain';
import { AlertTriangle } from 'lucide-react';

export function CompanionPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => readJson<ChatMessage[]>(keys.chat, []));
  const [input, setInput] = useState('');
  const [crisisOpen, setCrisisOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [summary, setSummary] = useState<{
    turns: number;
    dominantSentiment: string;
    themes: string[];
    recommendation: string;
  } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    writeJson(keys.chat, messages);
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, crisisOpen]);

  useEffect(() => {
    const load = async () => {
      try {
        const [sessionMessages, sessionSummary] = await Promise.all([listCompanionSession(), getCompanionSummary()]);
        if (sessionMessages.length > 0) setMessages(sessionMessages);
        setSummary(sessionSummary);
        setApiError(null);
      } catch {
        setApiError('Companion API unavailable; using local fallback responses.');
      }
    };
    void load();
  }, []);

  const refreshSummary = async () => {
    try {
      const next = await getCompanionSummary();
      setSummary(next);
    } catch {
      // non-blocking
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    setSending(true);
    try {
      const server = await sendCompanionMessage(text);
      const nextMessages = [...messages, server.userMessage, server.assistantMessage];
      setMessages(nextMessages);
      if (server.crisis) setCrisisOpen(true);
      setApiError(null);
      void refreshSummary();
    } catch {
      // local fallback keeps chat usable when API isn't running
      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        text,
        createdAt: new Date().toISOString(),
      };
      const nextMessages = [...messages, userMsg];
      const reply = companionReply(text, messages.filter((m) => m.role === 'user').length);
      if (reply.kind === 'crisis') {
        setMessages(nextMessages);
        setCrisisOpen(true);
      } else {
        const bot: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: reply.message,
          createdAt: new Date().toISOString(),
        };
        setMessages([...nextMessages, bot]);
      }
      setApiError('Companion API unavailable; showing local fallback responses.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Supportive companion</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This companion stores conversation context per session, summarizes trends, and surfaces crisis resources
          immediately if high-risk phrases appear.
        </p>
        {apiError ? <p className="mt-2 text-xs text-amber-600">{apiError}</p> : null}
      </header>

      {summary ? (
        <section className="card-pad">
          <h2 className="text-sm font-semibold text-foreground">Session summary</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {summary.turns} user turns · dominant tone: {summary.dominantSentiment}
          </p>
          {summary.themes.length > 0 ? (
            <p className="mt-1 text-xs text-muted-foreground">Themes: {summary.themes.join(', ')}</p>
          ) : null}
          <p className="mt-2 text-sm text-muted-foreground">{summary.recommendation}</p>
        </section>
      ) : null}

      <div className="card flex min-h-[420px] flex-col overflow-hidden">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Try: “I have not been sleeping well” or “Work has me constantly anxious.”
            </p>
          ) : null}
          {messages.map((m) => (
            <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
              <div
                className={
                  m.role === 'user'
                    ? 'max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3 py-2 text-sm text-primary-foreground'
                    : 'max-w-[85%] rounded-2xl rounded-bl-md border border-border bg-muted px-3 py-2 text-sm text-foreground'
                }
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <div className="border-t border-border p-3">
          <div className="flex gap-2">
            <label htmlFor="chat-input" className="sr-only">
              Message
            </label>
            <input
              id="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Share what is on your mind…"
              className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <button type="button" onClick={send} className="btn-secondary shrink-0 px-4">
              {sending ? '...' : 'Send'}
            </button>
          </div>
        </div>
      </div>

      {crisisOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="crisis-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
        >
          <div className="card max-w-md p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-6 w-6 shrink-0 text-amber-600" aria-hidden />
              <div>
                <h2 id="crisis-title" className="text-lg font-semibold text-foreground">
                  We are glad you reached out
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  It sounds like you may be in real pain. If you could hurt yourself or feel unsafe, please contact a
                  crisis line or emergency services now. This app cannot intervene in real time.
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" className="btn-primary w-full" onClick={() => setCrisisOpen(false)}>
                I have noted the resources
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
