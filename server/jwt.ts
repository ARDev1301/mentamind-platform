import jwt from 'jsonwebtoken';

export type SessionJwtPayload = {
  userId: string;
  identity: { name: string; number: string };
  role: 'USER' | 'ADMIN' | 'INSTITUTIONAL' | 'PARENT';
};

function getSecret(): string | null {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV !== 'production') {
    return 'mentamind-dev-secret-min-16-chars';
  }
  return null;
}

export function signSessionToken(payload: SessionJwtPayload): string {
  const secret = getSecret();
  if (!secret) {
    throw new Error('SESSION_SECRET must be set (min 16 characters) in production');
  }
  return jwt.sign(payload, secret, { expiresIn: '30d' });
}

export function verifySessionToken(token: string): SessionJwtPayload | null {
  const secret = getSecret();
  if (!secret) return null;
  try {
    const decoded = jwt.verify(token, secret);
    if (!decoded || typeof decoded !== 'object') return null;
    const d = decoded as Record<string, unknown>;
    if (typeof d.userId !== 'string') return null;
    const id = d.identity as Record<string, unknown> | undefined;
    if (!id || typeof id.name !== 'string' || typeof id.number !== 'string') return null;
    const role = d.role;
    if (role !== 'USER' && role !== 'ADMIN' && role !== 'INSTITUTIONAL' && role !== 'PARENT') return null;
    return { userId: d.userId, identity: { name: id.name, number: id.number }, role };
  } catch {
    return null;
  }
}
