import { Router } from 'express';
import { phraseToUserId } from '../phrase.js';
import { signSessionToken, verifySessionToken } from '../jwt.js';
const COOKIE = 'mentamind_session';
function adminAllowlist() {
    const raw = process.env.ADMIN_USER_IDS ?? '';
    return new Set(raw
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean));
}
export function createAuthRouter(getPrisma) {
    const router = Router();
    router.post('/login', async (req, res) => {
        const body = req.body;
        const { userId, recoveryPhrase, identity } = body;
        if (typeof userId !== 'string' ||
            !Array.isArray(recoveryPhrase) ||
            recoveryPhrase.length !== 12 ||
            !identity ||
            typeof identity.name !== 'string' ||
            typeof identity.number !== 'string') {
            return res.status(400).json({ error: 'invalid_body' });
        }
        const words = recoveryPhrase.map((w) => String(w).trim()).filter((w) => w.length > 0);
        if (words.length !== 12) {
            return res.status(400).json({ error: 'invalid_phrase' });
        }
        const expected = phraseToUserId(words);
        if (expected !== userId) {
            return res.status(401).json({ error: 'phrase_mismatch' });
        }
        const forumIdentity = { name: identity.name, number: identity.number };
        try {
            const prisma = getPrisma();
            let role = 'USER';
            if (prisma) {
                const allowAdmins = adminAllowlist();
                const dbUser = await prisma.appUser.upsert({
                    where: { userId },
                    update: allowAdmins.has(userId) ? { role: 'ADMIN' } : {},
                    create: { userId, role: allowAdmins.has(userId) ? 'ADMIN' : 'USER' },
                });
                role = dbUser.role;
            }
            else if (adminAllowlist().has(userId)) {
                role = 'ADMIN';
            }
            const token = signSessionToken({ userId, identity: forumIdentity, role });
            res.cookie(COOKIE, token, {
                httpOnly: true,
                sameSite: 'lax',
                secure: process.env.NODE_ENV === 'production',
                maxAge: 30 * 24 * 60 * 60 * 1000,
                path: '/',
            });
            return res.json({ ok: true, role });
        }
        catch (e) {
            console.error(e);
            return res.status(500).json({ error: 'token_error' });
        }
    });
    router.post('/logout', (_req, res) => {
        res.clearCookie(COOKIE, { path: '/' });
        res.json({ ok: true });
    });
    router.get('/me', (req, res) => {
        const raw = req.cookies?.[COOKIE];
        if (!raw || typeof raw !== 'string') {
            return res.status(401).json({ authenticated: false });
        }
        const payload = verifySessionToken(raw);
        if (!payload) {
            return res.status(401).json({ authenticated: false });
        }
        return res.json({ authenticated: true, userId: payload.userId, identity: payload.identity, role: payload.role });
    });
    return router;
}
export { COOKIE };
//# sourceMappingURL=auth.js.map