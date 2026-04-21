import { Router } from 'express';
import { crisisEvents } from '../state/companionState.js';
import { displayNameByUser, memoryFlags, memoryPosts } from '../state/communityState.js';
function safeName(userId) {
    return displayNameByUser.get(userId) ?? `Member-${userId.slice(0, 6)}`;
}
export function createAdminRouter(getPrisma) {
    const router = Router();
    router.get('/overview', async (_req, res) => {
        const prisma = getPrisma();
        const now = Date.now();
        const last24h = new Date(now - 24 * 60 * 60 * 1000);
        let moderationQueue = [];
        let crisisQueue = [];
        let dbHighRiskLast24h = 0;
        if (prisma) {
            dbHighRiskLast24h = await prisma.emotionAnalysis.count({
                where: {
                    createdAt: { gte: last24h },
                    OR: [{ intensity: 'high' }, { intensity: 'crisis' }],
                },
            });
            const dbFlags = await prisma.contentFlag.findMany({
                where: { status: 'open' },
                include: {
                    post: {
                        select: { content: true },
                    },
                },
                orderBy: { createdAt: 'desc' },
                take: 200,
            });
            moderationQueue = dbFlags.map((flag) => ({
                id: flag.id,
                postId: flag.postId,
                reason: flag.reason,
                createdAt: flag.createdAt.toISOString(),
                reporter: safeName(flag.reporterId),
                excerpt: flag.post?.content.slice(0, 180) ?? '(post unavailable)',
                status: flag.status,
            }));
            const dbCrisis = await prisma.crisisAlert.findMany({
                where: { status: 'open' },
                orderBy: { createdAt: 'desc' },
                take: 200,
            });
            crisisQueue = dbCrisis.map((event) => ({
                id: event.id,
                userId: event.userId,
                source: event.source,
                createdAt: event.createdAt.toISOString(),
                status: event.status,
                excerpt: event.excerpt,
            }));
        }
        else {
            const openFlags = memoryFlags.filter((f) => f.status === 'open');
            const openCrisis = crisisEvents.filter((e) => e.status === 'open');
            moderationQueue = openFlags
                .map((flag) => {
                const post = memoryPosts.find((p) => p.id === flag.postId);
                return {
                    id: flag.id,
                    postId: flag.postId,
                    reason: flag.reason,
                    createdAt: flag.createdAt,
                    reporter: safeName(flag.userId),
                    excerpt: post?.content.slice(0, 180) ?? '(post unavailable)',
                    status: flag.status,
                };
            })
                .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
            crisisQueue = openCrisis
                .map((event) => ({
                id: event.id,
                userId: event.userId,
                source: event.source,
                createdAt: event.createdAt,
                status: event.status,
                excerpt: event.excerpt,
            }))
                .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
        }
        return res.json({
            stats: {
                openModerationFlags: moderationQueue.length,
                openCrisisAlerts: crisisQueue.length,
                highRiskSignals24h: dbHighRiskLast24h + crisisQueue.length,
            },
            moderationQueue,
            crisisQueue,
        });
    });
    router.post('/flags/:id/resolve', async (req, res) => {
        const prisma = getPrisma();
        if (prisma) {
            const updated = await prisma.contentFlag.updateMany({
                where: { id: req.params.id, status: 'open' },
                data: { status: 'resolved', resolvedAt: new Date() },
            });
            if (updated.count === 0)
                return res.status(404).json({ error: 'flag_not_found' });
            return res.json({ ok: true });
        }
        const entry = memoryFlags.find((f) => f.id === req.params.id);
        if (!entry)
            return res.status(404).json({ error: 'flag_not_found' });
        entry.status = 'resolved';
        entry.resolvedAt = new Date().toISOString();
        return res.json({ ok: true });
    });
    router.post('/crisis/:id/resolve', async (req, res) => {
        const prisma = getPrisma();
        if (prisma) {
            const updated = await prisma.crisisAlert.updateMany({
                where: { id: req.params.id, status: 'open' },
                data: { status: 'resolved', resolvedAt: new Date() },
            });
            if (updated.count === 0)
                return res.status(404).json({ error: 'crisis_alert_not_found' });
            return res.json({ ok: true });
        }
        const entry = crisisEvents.find((e) => e.id === req.params.id);
        if (!entry)
            return res.status(404).json({ error: 'crisis_alert_not_found' });
        entry.status = 'resolved';
        entry.resolvedAt = new Date().toISOString();
        return res.json({ ok: true });
    });
    return router;
}
//# sourceMappingURL=admin.js.map