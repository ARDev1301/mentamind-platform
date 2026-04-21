import { describe, expect, it } from 'vitest';
import { signSessionToken, verifySessionToken } from '../server/jwt';

describe('jwt session payload', () => {
  it('round-trips with role value', () => {
    const token = signSessionToken({
      userId: 'user_123',
      identity: { name: 'Calm River', number: '#101' },
      role: 'ADMIN',
    });
    const payload = verifySessionToken(token);
    expect(payload?.role).toBe('ADMIN');
    expect(payload?.userId).toBe('user_123');
  });
});

