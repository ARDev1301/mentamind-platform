import type { NextFunction, Request, Response } from 'express';
import { verifySessionToken, type SessionJwtPayload } from './jwt.js';
import { COOKIE } from './routes/auth.js';

export type SessionRole = SessionJwtPayload['role'];

export type AuthedRequest = Request & {
  session?: SessionJwtPayload;
};

function readPayload(req: Request): SessionJwtPayload | null {
  const raw = req.cookies?.[COOKIE];
  if (typeof raw !== 'string') return null;
  return verifySessionToken(raw);
}

export function requireSession(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = readPayload(req);
  if (!payload) {
    res.status(401).json({ error: 'not_authenticated' });
    return;
  }
  req.session = payload;
  next();
}

export function requireRole(...roles: SessionRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const payload = req.session ?? readPayload(req);
    if (!payload) {
      res.status(401).json({ error: 'not_authenticated' });
      return;
    }
    if (!roles.includes(payload.role)) {
      res.status(403).json({ error: 'forbidden' });
      return;
    }
    req.session = payload;
    next();
  };
}

