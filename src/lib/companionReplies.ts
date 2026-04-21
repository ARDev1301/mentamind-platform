import { detectCrisis } from './crisis';

export type CompanionResult =
  | { kind: 'crisis' }
  | { kind: 'text'; message: string };

const defaults = [
  'Thank you for sharing that. You deserve support that feels steady, not rushed.',
  'It makes sense you would feel that way. What would feel kindest for your body right now—rest, water, or fresh air?',
  'I am not a clinician, but your experience is valid. Small steps still count.',
];

function pick<T>(arr: T[], n: number): T {
  return arr[n % arr.length]!;
}

export function companionReply(userText: string, turnIndex: number): CompanionResult {
  const t = userText.trim();
  if (!t) {
    return { kind: 'text', message: 'Take your time. When you are ready, write a few words about what is on your mind.' };
  }
  if (detectCrisis(t)) return { kind: 'crisis' };

  const lower = t.toLowerCase();

  if (/sleep|insomnia|tired|exhausted/.test(lower)) {
    return {
      kind: 'text',
      message:
        'Sleep struggles can echo through everything else. A wind-down ritual—even ten minutes without screens—can help signal safety to your nervous system.',
    };
  }
  if (/anxious|anxiety|panic|worried|stress/.test(lower)) {
    return {
      kind: 'text',
      message:
        'Anxiety often tries to solve tomorrow today. Try naming five things you can see and four you can hear, slowly, to anchor back to the present.',
    };
  }
  if (/lonely|alone|isolated/.test(lower)) {
    return {
      kind: 'text',
      message:
        'Loneliness is a signal, not a flaw. Even a brief message to someone you trust, or a support line, can be a bridge—not a burden.',
    };
  }
  if (/work|job|boss|deadline/.test(lower)) {
    return {
      kind: 'text',
      message:
        'Pressure at work can shrink your world. Boundaries are skills: clarify what is yours to carry today, and what can wait.',
    };
  }

  return { kind: 'text', message: pick(defaults, turnIndex) };
}
