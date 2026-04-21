import type { ErrorRequestHandler, RequestHandler } from 'express';
import * as Sentry from '@sentry/node';
import { randomUUID } from 'node:crypto';

export function initObservability() {
  if (process.env.SENTRY_DSN) {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV ?? 'development',
      tracesSampleRate: 0.1,
    });
  }
}

export const requestLogger: RequestHandler = (req, _res, next) => {
  const started = Date.now();
  const requestId = req.header('x-request-id') ?? randomUUID();
  req.headers['x-request-id'] = requestId;
  console.log(
    JSON.stringify({
      level: 'info',
      type: 'http_request',
      requestId,
      method: req.method,
      path: req.path,
      startedAt: new Date(started).toISOString(),
    }),
  );
  next();
};

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ error: 'not_found', path: req.path });
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const requestId = req.header('x-request-id') ?? 'unknown';
  if (process.env.SENTRY_DSN) {
    Sentry.captureException(err, {
      tags: { requestId, path: req.path },
    });
  }
  console.error(
    JSON.stringify({
      level: 'error',
      type: 'http_error',
      requestId,
      path: req.path,
      message: err instanceof Error ? err.message : 'unknown_error',
    }),
  );
  res.status(500).json({ error: 'internal_error', requestId });
};

