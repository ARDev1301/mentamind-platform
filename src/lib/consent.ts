import { keys, readString, writeString } from './storage';

export const CONSENT_VERSION = 1;

export function hasConsent(): boolean {
  return readString(keys.consent, '') === `v${CONSENT_VERSION}`;
}

export function acceptConsent(): void {
  writeString(keys.consent, `v${CONSENT_VERSION}`);
}
