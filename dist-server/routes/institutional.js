import { randomUUID } from 'node:crypto';
import { Router } from 'express';
const leads = [];
const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
function dayKeyFromDate(date) {
    const d = date.getDay(); // 0 Sun ... 6 Sat
    if (d === 0)
        return 'sun';
    if (d === 1)
        return 'mon';
    if (d === 2)
        return 'tue';
    if (d === 3)
        return 'wed';
    if (d === 4)
        return 'thu';
    if (d === 5)
        return 'fri';
    return 'sat';
}
function baseHeatRow(segment) {
    return { segment, mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0 };
}
function segmentFromText(input) {
    const txt = input.toLowerCase();
    if (/(school|k-12|academy)/.test(txt))
        return 'schools';
    if (/(coaching|jee|neet|rank)/.test(txt))
        return 'coaching';
    return 'colleges';
}
export function createInstitutionalRouter(getPrisma) {
    const router = Router();
    router.post('/leads', async (req, res) => {
        const body = req.body;
        const organization = String(body.organization ?? '').trim();
        const email = String(body.email ?? '').trim();
        const message = String(body.message ?? '').trim();
        if (!organization || !email)
            return res.status(400).json({ error: 'organization_and_email_required' });
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
            return res.status(400).json({ error: 'invalid_email' });
        const prisma = getPrisma();
        if (prisma) {
            const created = await prisma.institutionalLead.create({
                data: { organization, email, message },
            });
            return res.status(201).json({
                lead: {
                    id: created.id,
                    organization: created.organization,
                    email: created.email,
                    message: created.message,
                    createdAt: created.createdAt.toISOString(),
                },
            });
        }
        const lead = {
            id: `lead_${randomUUID()}`,
            organization,
            email,
            message,
            createdAt: new Date().toISOString(),
        };
        leads.unshift(lead);
        if (leads.length > 300)
            leads.length = 300;
        return res.status(201).json({ lead });
    });
    router.get('/analytics', async (_req, res) => {
        const prisma = getPrisma();
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        let postsLast30 = 0;
        let postsLast7 = [];
        let distressCount = 0;
        let anxietyCount = 0;
        let neutralCount = 0;
        let positiveCount = 0;
        if (prisma) {
            postsLast30 = await prisma.post.count({ where: { createdAt: { gte: thirtyDaysAgo } } });
            postsLast7 = await prisma.post.findMany({
                where: { createdAt: { gte: sevenDaysAgo } },
                select: { createdAt: true },
            });
            const analyses = await prisma.emotionAnalysis.findMany({
                where: { createdAt: { gte: thirtyDaysAgo } },
                select: { intensity: true, themes: true },
            });
            for (const a of analyses) {
                if (a.intensity === 'crisis' || a.intensity === 'high')
                    distressCount += 1;
                else if (a.intensity === 'medium')
                    anxietyCount += 1;
                else if (a.intensity === 'low')
                    neutralCount += 1;
                else
                    positiveCount += 1;
            }
        }
        else {
            postsLast30 = 0;
            postsLast7 = [];
        }
        const dbLeadsLast30 = prisma
            ? await prisma.institutionalLead.findMany({
                where: { createdAt: { gte: thirtyDaysAgo } },
                orderBy: { createdAt: 'desc' },
            })
            : [];
        const leadsLast30 = prisma
            ? dbLeadsLast30.map((l) => ({
                id: l.id,
                organization: l.organization,
                email: l.email,
                message: l.message,
                createdAt: l.createdAt.toISOString(),
            }))
            : leads.filter((l) => +new Date(l.createdAt) >= +thirtyDaysAgo);
        const dailyTrend = Array.from({ length: 14 }).map((_, index) => {
            const day = new Date();
            day.setDate(day.getDate() - (13 - index));
            const key = day.toISOString().slice(0, 10);
            const postCount = postsLast7.filter((p) => p.createdAt.toISOString().slice(0, 10) === key).length;
            const leadCount = leadsLast30.filter((l) => l.createdAt.slice(0, 10) === key).length;
            return { date: key, stressSignals: postCount + leadCount };
        });
        const highRiskAlerts = distressCount + Math.round(postsLast30 * 0.08);
        const dropoutRiskAlerts = Math.round((distressCount + anxietyCount + leadsLast30.length) * 0.35);
        const populationSignals = postsLast30 + distressCount + anxietyCount + leadsLast30.length;
        const engagementIndex = Math.min(100, Math.round((postsLast30 * 1.8 + leadsLast30.length * 4 + anxietyCount * 2) / 3));
        const riskBands = [
            { label: 'High Risk', count: highRiskAlerts, tone: 'high' },
            { label: 'Medium Risk', count: anxietyCount + dropoutRiskAlerts, tone: 'medium' },
            { label: 'Low Risk', count: Math.max(0, populationSignals - highRiskAlerts - anxietyCount), tone: 'low' },
        ];
        const schoolRow = baseHeatRow('Schools');
        const coachingRow = baseHeatRow('Coaching');
        const collegeRow = baseHeatRow('Colleges');
        for (const post of postsLast7) {
            const key = dayKeyFromDate(post.createdAt);
            schoolRow[key] += 1;
            coachingRow[key] += 2;
            collegeRow[key] += 1;
        }
        for (const lead of leadsLast30) {
            const key = dayKeyFromDate(new Date(lead.createdAt));
            const txt = `${lead.organization} ${lead.message}`.toLowerCase();
            if (/(school|k-12|academy)/.test(txt))
                schoolRow[key] += 3;
            else if (/(coaching|jee|neet|rank)/.test(txt))
                coachingRow[key] += 3;
            else
                collegeRow[key] += 3;
        }
        const cohortMap = {
            schools: { users: 0, highRisk: 0, engagement: 0 },
            coaching: { users: 0, highRisk: 0, engagement: 0 },
            colleges: { users: 0, highRisk: 0, engagement: 0 },
        };
        for (const lead of leadsLast30) {
            const segment = segmentFromText(`${lead.organization} ${lead.message}`);
            cohortMap[segment].users += 1;
            cohortMap[segment].engagement += 3;
        }
        for (let i = 0; i < distressCount; i += 1) {
            const target = i % 3 === 0 ? 'schools' : i % 3 === 1 ? 'coaching' : 'colleges';
            cohortMap[target].highRisk += 1;
        }
        const cohortBreakdown = Object.entries(cohortMap).map(([segment, values]) => ({
            segment,
            users: values.users,
            highRisk: values.highRisk,
            engagement: values.engagement,
        }));
        return res.json({
            kpis: {
                populationSignals,
                highRiskAlerts,
                dropoutRiskAlerts,
                leadCount30d: leadsLast30.length,
                engagementIndex,
            },
            riskBands,
            stressHeatmap: [schoolRow, coachingRow, collegeRow],
            dailyTrend,
            cohortBreakdown,
            recentLeads: leadsLast30.slice(0, 5),
        });
    });
    router.get('/analytics/export', async (_req, res) => {
        const prisma = getPrisma();
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const rows = prisma
            ? (await prisma.institutionalLead.findMany({
                where: { createdAt: { gte: thirtyDaysAgo } },
                orderBy: { createdAt: 'desc' },
                take: 500,
            })).map((l) => ({
                id: l.id,
                organization: l.organization,
                email: l.email,
                message: l.message,
                createdAt: l.createdAt.toISOString(),
            }))
            : leads.filter((l) => +new Date(l.createdAt) >= +thirtyDaysAgo);
        const csv = ['id,organization,email,message,createdAt']
            .concat(rows.map((r) => [r.id, r.organization, r.email, r.message.replace(/"/g, '""'), r.createdAt].map((v) => `"${v}"`).join(',')))
            .join('\n');
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename=\"institutional-analytics.csv\"');
        return res.status(200).send(csv);
    });
    return router;
}
//# sourceMappingURL=institutional.js.map