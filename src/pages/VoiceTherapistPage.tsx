import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff } from 'lucide-react';
import { getVoiceSession, getVoiceSummary, sendVoiceTranscript } from '@/lib/voiceApi';

type VoiceTurn = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

declare global {
  interface Window {
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    SpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

export function VoiceTherapistPage() {
  const [turns, setTurns] = useState<VoiceTurn[]>([]);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<{ turns: number; themes: string[]; recommendation: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const hasSpeech = useMemo(() => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition), []);

  const refresh = async () => {
    try {
      const [session, nextSummary] = await Promise.all([getVoiceSession(), getVoiceSummary()]);
      setTurns(session);
      setSummary(nextSummary);
      setError(null);
    } catch {
      setError('Voice API unavailable. Ensure backend is running and authenticated session exists.');
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.97;
    utter.pitch = 1;
    window.speechSynthesis.speak(utter);
  };

  const startListening = () => {
    if (!hasSpeech || busy) return;
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-IN';
    rec.onresult = async (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0]?.transcript ?? '')
        .join(' ')
        .trim();
      if (!transcript) return;
      setBusy(true);
      try {
        const response = await sendVoiceTranscript(transcript);
        setTurns((prev) => [...prev, response.userTurn, response.assistantTurn]);
        speak(response.assistantTurn.text);
        const nextSummary = await getVoiceSummary();
        setSummary(nextSummary);
        if (response.crisis) {
          setError('Crisis language detected. Please use immediate support resources.');
        } else {
          setError(null);
        }
      } catch {
        setError('Could not process voice transcript.');
      } finally {
        setBusy(false);
      }
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Voice therapist (MVP)</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Speak naturally, receive immediate grounded support, and review voice session summaries.
        </p>
      </header>

      <section className="card-pad">
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-primary" disabled={listening || busy || !hasSpeech} onClick={startListening}>
            <Mic className="h-4 w-4" /> {busy ? 'Processing...' : 'Start speaking'}
          </button>
          <button type="button" className="btn-outline" disabled={!listening} onClick={stopListening}>
            <MicOff className="h-4 w-4" /> Stop capture
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={() => {
              stopListening();
              window.speechSynthesis?.cancel();
            }}
          >
            <PhoneOff className="h-4 w-4" /> End call
          </button>
        </div>
        {!hasSpeech ? <p className="mt-3 text-xs text-amber-600">This browser does not support SpeechRecognition API.</p> : null}
        {error ? <p className="mt-3 text-xs text-amber-600">{error}</p> : null}
      </section>

      {summary ? (
        <section className="card-pad">
          <h2 className="text-base font-semibold text-foreground">Session summary</h2>
          <p className="mt-1 text-sm text-muted-foreground">{summary.turns} user turns</p>
          <p className="mt-1 text-sm text-muted-foreground">Themes: {summary.themes.join(', ')}</p>
          <p className="mt-2 text-sm text-muted-foreground">{summary.recommendation}</p>
        </section>
      ) : null}

      <section className="card-pad">
        <h2 className="text-base font-semibold text-foreground">Voice transcript</h2>
        {turns.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No turns yet. Start speaking to begin.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {turns.map((turn) => (
              <li key={turn.id} className={turn.role === 'assistant' ? 'rounded-xl border border-border bg-muted p-3' : 'rounded-xl bg-primary/10 p-3'}>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{turn.role === 'assistant' ? 'AI therapist' : 'You'}</p>
                <p className="mt-1 text-sm text-foreground">{turn.text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

