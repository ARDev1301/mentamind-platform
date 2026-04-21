import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { PrismaClient } from '@prisma/client';
import { createAuthRouter } from './routes/auth.js';
import { createAdminRouter } from './routes/admin.js';
import { createCommunityRouter } from './routes/community.js';
import { createCompanionRouter } from './routes/companion.js';
import { createInstitutionalRouter } from './routes/institutional.js';
import { createParentRouter } from './routes/parent.js';
import { createTherapyRouter } from './routes/therapy.js';
import { createVoiceRouter } from './routes/voice.js';
import { requireRole, requireSession } from './authz.js';
import { errorHandler, initObservability, notFoundHandler, requestLogger } from './observability.js';
const PORT = Number(process.env.PORT) || 4000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const REQUIRE_DATABASE = process.env.REQUIRE_DATABASE === 'true' || process.env.NODE_ENV === 'production';
initObservability();
let prisma = null;
function getPrisma() {
    if (!process.env.DATABASE_URL)
        return null;
    if (!prisma)
        prisma = new PrismaClient();
    return prisma;
}
const app = express();
const allowedOrigins = new Set([
    FRONTEND_ORIGIN,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
]);
app.use(cors({
    origin: (origin, cb) => {
        if (!origin)
            return cb(null, true);
        return cb(null, allowedOrigins.has(origin));
    },
    credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: '256kb' }));
app.use(requestLogger);
app.get('/health', (_req, res) => {
    return res.json({ ok: true, service: 'mentamind-api' });
});
app.get('/healthz', (_req, res) => {
    return res.status(200).json({ ok: true });
});
app.get('/readyz', async (_req, res) => {
    const p = getPrisma();
    if (!p) {
        if (REQUIRE_DATABASE) {
            return res.status(503).json({ ok: false, database: false, reason: 'database_required' });
        }
        return res.status(200).json({ ok: true, database: false, reason: 'no_database_url' });
    }
    try {
        await p.$queryRaw `SELECT 1`;
        return res.status(200).json({ ok: true, database: true });
    }
    catch {
        return res.status(503).json({ ok: false, database: false, reason: 'unreachable' });
    }
});
app.use('/api/auth', createAuthRouter(getPrisma));
app.use('/api/community', createCommunityRouter(getPrisma));
app.use('/api/companion', createCompanionRouter(getPrisma));
app.use('/api/voice', requireSession, createVoiceRouter(getPrisma));
app.use('/api/therapy', requireSession, createTherapyRouter(getPrisma));
app.use('/api/parent', requireSession, requireRole('PARENT', 'ADMIN'), createParentRouter(getPrisma));
app.use('/api/institutional', requireSession, requireRole('ADMIN', 'INSTITUTIONAL'), createInstitutionalRouter(getPrisma));
app.use('/api/admin', requireSession, requireRole('ADMIN'), createAdminRouter(getPrisma));
app.use(notFoundHandler);
app.use(errorHandler);
async function assertStartupReady() {
    const p = getPrisma();
    if (REQUIRE_DATABASE && !p) {
        throw new Error('REQUIRE_DATABASE=true but DATABASE_URL is not set');
    }
    if (p)
        await p.$queryRaw `SELECT 1`;
}
assertStartupReady()
    .then(() => {
    app.listen(PORT, () => {
        console.log(`[mentamind-api] http://127.0.0.1:${PORT} (FRONTEND_ORIGIN=${FRONTEND_ORIGIN})`);
    });
})
    .catch((err) => {
    console.error('[startup] failed', err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map