import { Router } from 'express';
import { verifySessionToken } from '../jwt.js';
import { COOKIE } from './auth.js';
function parentIdFromCookie(req) {
    const raw = req.cookies?.[COOKIE];
    if (typeof raw !== 'string')
        return null;
    const payload = verifySessionToken(raw);
    return payload?.userId ?? null;
}
export function createParentRouter(getPrisma) {
    const router = Router();
    router.post('/children/link', async (req, res) => {
        const parentUserId = parentIdFromCookie(req);
        if (!parentUserId)
            return res.status(401).json({ error: 'not_authenticated' });
        const childUserId = String(req.body?.childUserId ?? '').trim();
        if (!childUserId)
            return res.status(400).json({ error: 'child_user_id_required' });
        const prisma = getPrisma();
        if (!prisma)
            return res.status(503).json({ error: 'database_required' });
        const link = await prisma.parentChildLink.upsert({
            where: { parentUserId_childUserId: { parentUserId, childUserId } },
            update: {},
            create: { parentUserId, childUserId },
        });
        return res.status(201).json({ link });
    });
    router.get('/dashboard', async (req, res) => {
        const parentUserId = parentIdFromCookie(req);
        if (!parentUserId)
            return res.status(401).json({ error: 'not_authenticated' });
        const prisma = getPrisma();
        if (!prisma)
            return res.status(503).json({ error: 'database_required' });
        const links = await prisma.parentChildLink.findMany({
            where: { parentUserId },
            orderBy: { createdAt: 'asc' },
        });
        const childIds = links.map((l) => l.childUserId);
        if (childIds.length === 0) {
            return res.json({
                children: [],
                alerts: [],
                guidance: ['Link at least one child user ID to view reports.'],
            });
        }
        const analyses = await prisma.emotionAnalysis.findMany({
            where: { sessionId: { in: childIds } },
            orderBy: { createdAt: 'desc' },
            take: 400,
        });
        const children = childIds.map((childId) => {
            const childAnalyses = analyses.filter((a) => a.sessionId === childId);
            const recent = childAnalyses.slice(0, 10);
            const high = recent.filter((a) => a.intensity === 'high' || a.intensity === 'crisis').length;
            const medium = recent.filter((a) => a.intensity === 'medium').length;
            const status = high > 1 ? 'high_alert' : medium > 2 ? 'watch' : 'stable';
            return {
                childUserId: childId,
                status,
                highSignals: high,
                mediumSignals: medium,
                recentThemes: [...new Set(recent.flatMap((a) => a.themes))].slice(0, 4),
            };
        });
        const alerts = children
            .filter((c) => c.status !== 'stable')
            .map((c) => ({
            childUserId: c.childUserId,
            severity: c.status,
            message: c.status === 'high_alert'
                ? 'High-intensity emotional signals observed. Consider immediate check-in and professional support.'
                : 'Rising stress signals observed. Increase supportive check-ins this week.',
        }));
        return res.json({
            children,
            alerts,
            guidance: [
                'Use non-judgmental questions and avoid performance pressure framing.',
                'Escalate to licensed support if high-risk alerts persist.',
            ],
        });
    });
    return router;
}
//# sourceMappingURL=parent.js.map