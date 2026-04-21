export type Helpline = { name: string; number: string; note: string };

export const helplinesIndia: Helpline[] = [
  { name: 'iCall', number: '9152987821', note: 'TISS Mumbai' },
  { name: 'Vandrevala Foundation', number: '1860-2662-345', note: '24/7' },
  { name: 'NIMHANS', number: '080-46110007', note: 'Bangalore' },
];

const crisisPatterns =
  /\b(suicid|kill myself|end my life|want to die|can't go on|cannot go on|self harm|hurt myself)\b/i;

export function detectCrisis(text: string): boolean {
  return crisisPatterns.test(text);
}
