import { useMemo, useState } from 'react';
import {
  getScreeningTest,
  screeningTests,
  bandForScore,
  bandGuidance,
  likertLabels,
  totalScore,
  type ScreeningTestId,
  type Likert,
} from '@/lib/screening';
import { keys, readJson, writeJson } from '@/lib/storage';
import type { ScreeningHistoryItem } from '@/types/domain';

type Step = 'intro' | 'questions' | 'results';

export function ScreeningPage() {
  const [testId, setTestId] = useState<ScreeningTestId>('phq9');
  const [step, setStep] = useState<Step>('intro');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Likert[]>(() => new Array(getScreeningTest('phq9').questions.length).fill(0) as Likert[]);
  const [score, setScore] = useState<number | null>(null);
  const [resultBand, setResultBand] = useState<ReturnType<typeof bandForScore> | null>(null);

  const selectedTest = useMemo(() => getScreeningTest(testId), [testId]);
  const question = selectedTest.questions[index]!;
  const progress = useMemo(() => ((index + 1) / selectedTest.questions.length) * 100, [index, selectedTest.questions.length]);

  const finish = () => {
    const s = totalScore(answers);
    setScore(s);
    const band = bandForScore(selectedTest.id, s);
    setResultBand(band);
    const item: ScreeningHistoryItem = {
      id: crypto.randomUUID(),
      testId: selectedTest.id,
      testTitle: selectedTest.title,
      score: s,
      band,
      createdAt: new Date().toISOString(),
    };
    const hist = readJson<ScreeningHistoryItem[]>(keys.screeningHistory, []);
    writeJson(keys.screeningHistory, [item, ...hist].slice(0, 30));
    setStep('results');
  };

  const guidance = resultBand ? bandGuidance(selectedTest.id, resultBand) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Wellness check-in</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Choose a validated screening flow and answer based on the last two weeks. This is{' '}
          <strong className="text-foreground">not</strong> a diagnosis. If you are in crisis, use the resources at the bottom of every page.
        </p>
      </header>

      {step === 'intro' ? (
        <section className="card-pad">
          <div className="grid gap-3 sm:grid-cols-2">
            {screeningTests.map((test) => (
              <button
                key={test.id}
                type="button"
                onClick={() => setTestId(test.id)}
                className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                  testId === test.id
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-background hover:border-primary/50 hover:bg-muted/60'
                }`}
              >
                <p className="text-sm font-semibold text-foreground">{test.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{test.subtitle}</p>
                <p className="mt-2 text-xs text-muted-foreground">{test.questions.length} questions</p>
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            You will answer {selectedTest.questions.length} questions from {selectedTest.title}. There are no wrong
            answers, just a snapshot.
          </p>
          <button
            type="button"
            className="btn-primary mt-6"
            onClick={() => {
              setStep('questions');
              setIndex(0);
              setAnswers(new Array(selectedTest.questions.length).fill(0) as Likert[]);
              setScore(null);
              setResultBand(null);
            }}
          >
            Begin check-in
          </button>
        </section>
      ) : null}

      {step === 'questions' ? (
        <section className="card-pad">
          <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {selectedTest.title} · Question {index + 1} of {selectedTest.questions.length}
          </p>
          <h2 className="mt-2 text-lg font-semibold text-foreground">{question.text}</h2>
          <div className="mt-4 grid gap-2">
            {likertLabels.map((opt) => (
              <label
                key={opt.value}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-3 py-2 text-sm transition-colors hover:border-primary/50 hover:bg-muted/50"
              >
                <input
                  type="radio"
                  name="likert"
                  checked={answers[index] === opt.value}
                  onChange={() => {
                    const next = [...answers];
                    next[index] = opt.value;
                    setAnswers(next as Likert[]);
                  }}
                />
                <span className="text-foreground">{opt.label}</span>
              </label>
            ))}
          </div>
          <div className="mt-6 flex justify-between gap-3">
            <button
              type="button"
              className="btn-outline px-4 disabled:opacity-40"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
            >
              Back
            </button>
            {index < selectedTest.questions.length - 1 ? (
              <button type="button" className="btn-primary px-4" onClick={() => setIndex((i) => i + 1)}>
                Next
              </button>
            ) : (
              <button type="button" className="btn-primary px-4" onClick={finish}>
                See summary
              </button>
            )}
          </div>
        </section>
      ) : null}

      {step === 'results' && score !== null && guidance ? (
        <section className="card-pad space-y-4">
          <p className="text-sm text-muted-foreground">
            {selectedTest.title} total score: {score} / {selectedTest.questions.length * 3}
          </p>
          <h2 className="text-xl font-semibold text-foreground">{guidance.title}</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            {guidance.body.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <button
            type="button"
            className="btn-outline mt-2 px-4"
            onClick={() => {
              setStep('intro');
              setScore(null);
              setResultBand(null);
            }}
          >
            Done
          </button>
        </section>
      ) : null}
    </div>
  );
}
