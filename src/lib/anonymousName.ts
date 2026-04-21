import { keys, readString, writeString } from './storage';
import { getSession } from './session';

const ADJECTIVES = [
  'Calm',
  'Gentle',
  'Quiet',
  'Warm',
  'Soft',
  'Steady',
  'Kind',
  'Brave',
  'Hopeful',
  'Patient',
];

const NOUNS = [
  'River',
  'Meadow',
  'Harbor',
  'Lantern',
  'Cedar',
  'Dawn',
  'Breeze',
  'Anchor',
  'Willow',
  'Horizon',
];

function randomPick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

/** Deterministic-ish name from seed so the same browser keeps one persona. */
export function displayNameFromSeed(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  const rng = (() => {
    let s = Math.abs(h) + 1;
    return () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
  })();
  return `${randomPick(ADJECTIVES, rng)}${randomPick(NOUNS, rng)}`;
}

export function browserSeed(): string {
  try {
    const next = readString(keys.deviceSeed, '');
    if (next) return next;

    const legacy = localStorage.getItem('mm_device_seed');
    if (legacy) {
      writeString(keys.deviceSeed, legacy);
      localStorage.removeItem('mm_device_seed');
      return legacy;
    }

    const created = crypto.randomUUID();
    writeString(keys.deviceSeed, created);
    return created;
  } catch {
    return 'anonymous';
  }
}

export function getOrCreateDisplayName(): string {
  const session = getSession();
  if (session) {
    return `${session.identity.name} ${session.identity.number}`.trim();
  }
  const existing = readString(keys.displayName, '');
  if (existing) return existing;
  const name = displayNameFromSeed(browserSeed());
  writeString(keys.displayName, name);
  return name;
}
