/**
 * Identity + recovery phrase helpers (aligned with legacy Menta-Anon-Forum login).
 * Reference only: `old/Menta-Anon-Forum/src/app/login/page.tsx`
 */

const WORD_LIST = [
  'ocean',
  'galaxy',
  'mountain',
  'river',
  'silence',
  'forest',
  'echo',
  'breeze',
  'solar',
  'lunar',
  'crystal',
  'orbit',
  'meadow',
  'aurora',
  'whisper',
  'harmony',
  'serenity',
  'cascade',
  'twilight',
  'ember',
  'mist',
  'zen',
  'bloom',
  'drift',
  'haven',
  'frost',
  'glow',
  'haze',
  'calm',
  'wave',
  'cloud',
  'star',
  'moon',
  'sun',
  'rain',
  'wind',
  'leaf',
  'stone',
  'light',
  'shadow',
  'dream',
  'hope',
];

const ADJECTIVES = [
  'Peaceful',
  'Gentle',
  'Calm',
  'Serene',
  'Tranquil',
  'Brave',
  'Kind',
  'Wise',
  'Bright',
  'Warm',
  'Hopeful',
  'Radiant',
  'Mindful',
  'Graceful',
  'Tender',
];

const ANIMALS = [
  'Butterfly',
  'Owl',
  'Fox',
  'Deer',
  'Swan',
  'Dove',
  'Phoenix',
  'Dolphin',
  'Hummingbird',
  'Panda',
  'Otter',
  'Rabbit',
  'Eagle',
  'Wolf',
  'Bear',
];

export type ForumIdentity = { name: string; number: string };

export function generateRecoveryPhrase(): string[] {
  const phrase: string[] = [];
  for (let i = 0; i < 12; i++) {
    phrase.push(WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)]!);
  }
  return phrase;
}

export function generateIdentity(): ForumIdentity {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]!;
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)]!;
  const number = Math.floor(1000 + Math.random() * 9000).toString();
  return { name: `${adj} ${animal}`, number: `#${number}` };
}

export function phraseToUserId(phrase: string[]): string {
  const joined = phrase.join('-');
  let hash = 0;
  for (let i = 0; i < joined.length; i++) {
    const char = joined.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return `user-${Math.abs(hash).toString(16)}`;
}
