import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { verifySessionToken } from '../jwt.js';
import { COOKIE } from './auth.js';
import { companionSessions, crisisEvents } from '../state/companionState.js';
const crisisPattern = /\b(suicid|kill myself|end my life|want to die|can't go on|cannot go on|self harm|hurt myself|overdose|better off dead)\b/i;
function getSessionState(userId) {
    const existing = companionSessions.get(userId);
    if (existing)
        return existing;
    const created = { messages: [] };
    companionSessions.set(userId, created);
    return created;
}
function readUserId(req) {
    const raw = req.cookies?.[COOKIE];
    if (typeof raw === 'string') {
        const payload = verifySessionToken(raw);
        if (payload)
            return payload.userId;
    }
    const headerUser = req.header('x-user-id');
    if (typeof headerUser === 'string' && headerUser.trim())
        return headerUser.trim();
    return null;
}
function detectSentiment(input) {
    const t = input.toLowerCase();
    if (/(hopeless|empty|worthless|broken|numb|cry|alone)/.test(t))
        return 'distressed';
    if (/(anxious|panic|worried|stress|overwhelm|restless)/.test(t))
        return 'anxious';
    if (/(better|grateful|okay|calm|relief|improving)/.test(t))
        return 'positive';
    return 'neutral';
}
function assistantReply(input, turnIndex) {
    const sentiment = detectSentiment(input);
    if (crisisPattern.test(input)) {
        return {
            crisis: true,
            sentiment: 'distressed',
            text: "I'm really sorry you're feeling this much pain. You are not alone. Please contact a trusted person and a crisis line immediately. In India, you can call iCall (9152987821), Vandrevala Foundation (1860-2662-345), or NIMHANS (080-46110007).",
        };
    }
    const t = input.toLowerCase();
    if (/sleep|insomnia|tired|exhausted/.test(t)) {
        return {
            crisis: false,
            sentiment,
            text: 'Sleep disruption can make everything heavier. A short wind-down routine, dim lights, and screen-off time can help your body settle.',
        };
    }
    if (/anxious|anxiety|panic|worried|stress/.test(t)) {
        return {
            crisis: false,
            sentiment,
            text: 'That sounds really intense. Try grounding with 5 things you can see, 4 you can feel, and 3 you can hear. We can also break one stressor into smaller steps.',
        };
    }
    if (/work|job|boss|deadline|study|exam/.test(t)) {
        return {
            crisis: false,
            sentiment,
            text: 'Performance pressure can feel relentless. Let us pick one task that is truly essential today and intentionally lower the bar for the rest.',
        };
    }
    const fallback = [
        'Thank you for sharing that. You do not have to carry it alone.',
        'It makes sense you feel this way. Would you like to name the hardest part first?',
        'I hear you. Small supportive steps still count, even today.',
    ];
    return { crisis: false, sentiment, text: fallback[turnIndex % fallback.length] ?? fallback[0] };
}
function computeSummary(messages) {
    const userMessages = messages.filter((m) => m.role === 'user');
    const assistantMessages = messages.filter((m) => m.role === 'assistant');
    const sentimentCounts = { distressed: 0, anxious: 0, neutral: 0, positive: 0 };
    for (const m of userMessages) {
        sentimentCounts[m.sentiment ?? 'neutral'] += 1;
    }
    const dominant = Object.entries(sentimentCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'neutral';
    const joined = userMessages.map((m) => m.text.toLowerCase()).join(' ');
    const themes = [];
    if (/(sleep|insomnia|tired|exhausted)/.test(joined))
        themes.push('sleep');
    if (/(work|job|deadline|exam|study)/.test(joined))
        themes.push('performance pressure');
    if (/(anxious|panic|stress|worry)/.test(joined))
        themes.push('anxiety');
    if (/(alone|lonely|isolated|relationship|breakup)/.test(joined))
        themes.push('connection & relationships');
    return {
        turns: userMessages.length,
        assistantTurns: assistantMessages.length,
        dominantSentiment: dominant,
        themes: themes.slice(0, 4),
        recommendation: dominant === 'distressed'
            ? 'Prioritize safety, social contact, and professional support soon.'
            : dominant === 'anxious'
                ? 'Use grounding + routines; continue journaling and check-ins.'
                : 'Continue reflective check-ins and keep steady self-care habits.',
    };
}
export function createCompanionRouter(getPrisma) {
    const router = Router();
    router.get('/session', (req, res) => {
        const userId = readUserId(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        const state = getSessionState(userId);
        return res.json({ messages: state.messages });
    });
    router.post('/message', async (req, res) => {
        const userId = readUserId(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        const text = String(req.body?.text ?? '').trim();
        if (!text)
            return res.status(400).json({ error: 'empty_message' });
        if (text.length > 1000)
            return res.status(400).json({ error: 'message_too_long' });
        const state = getSessionState(userId);
        const userTurn = state.messages.filter((m) => m.role === 'user').length;
        const reply = assistantReply(text, userTurn);
        const userMsg = {
            id: `user_${randomUUID()}`,
            role: 'user',
            text,
            createdAt: new Date().toISOString(),
            sentiment: detectSentiment(text),
        };
        const assistantMsg = {
            id: `assistant_${randomUUID()}`,
            role: 'assistant',
            text: reply.text,
            createdAt: new Date().toISOString(),
            sentiment: reply.sentiment,
        };
        state.messages.push(userMsg, assistantMsg);
        const prisma = getPrisma();
        if (reply.crisis) {
            if (prisma) {
                try {
                    await prisma.crisisAlert.create({
                        data: {
                            userId,
                            source: 'companion',
                            excerpt: text.slice(0, 180),
                            status: 'open',
                        },
                    });
                }
                catch {
                    crisisEvents.unshift({
                        id: `crisis_${randomUUID()}`,
                        userId,
                        source: 'companion',
                        excerpt: text.slice(0, 180),
                        createdAt: new Date().toISOString(),
                        status: 'open',
                    });
                }
            }
            else {
                crisisEvents.unshift({
                    id: `crisis_${randomUUID()}`,
                    userId,
                    source: 'companion',
                    excerpt: text.slice(0, 180),
                    createdAt: new Date().toISOString(),
                    status: 'open',
                });
            }
            if (crisisEvents.length > 400)
                crisisEvents.length = 400;
        }
        // Optional analytics persistence if DB configured.
        if (prisma && userTurn > 0 && (userTurn + 1) % 5 === 0) {
            const summary = computeSummary(state.messages);
            try {
                await prisma.emotionAnalysis.create({
                    data: {
                        sessionId: userId,
                        primaryEmotions: [summary.dominantSentiment],
                        secondaryEmotions: [],
                        themes: summary.themes,
                        possibleCoreIssue: summary.themes[0] ?? 'general_distress',
                        intensity: summary.dominantSentiment === 'distressed' ? 'high' : summary.dominantSentiment,
                        messageCount: summary.turns,
                    },
                });
            }
            catch {
                // Non-blocking analytics write.
            }
        }
        return res.status(201).json({
            userMessage: userMsg,
            assistantMessage: assistantMsg,
            crisis: reply.crisis,
        });
    });
    router.get('/summary', (req, res) => {
        const userId = readUserId(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        const state = getSessionState(userId);
        return res.json({ summary: computeSummary(state.messages) });
    });
    return router;
}
//# sourceMappingURL=companion.js.map