import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { verifySessionToken } from '../jwt.js';
import { COOKIE } from './auth.js';
const sessions = new Map();
const crisisPattern = /\b(suicid|kill myself|end my life|want to die|can't go on|cannot go on|self harm|hurt myself|overdose|better off dead)\b/i;
function readUserId(req) {
    const raw = req.cookies?.[COOKIE];
    if (typeof raw === 'string') {
        const payload = verifySessionToken(raw);
        if (payload)
            return payload.userId;
    }
    return null;
}
function replyForVoice(input) {
    const lower = input.toLowerCase();
    if (crisisPattern.test(lower)) {
        return {
            crisis: true,
            text: "I hear how painful this feels. Please contact immediate support now: iCall 9152987821, Vandrevala 1860-2662-345, NIMHANS 080-46110007. You do not have to face this alone.",
        };
    }
    if (/anxious|panic|worry|stress/.test(lower)) {
        return {
            crisis: false,
            text: 'Let us slow the body first. Inhale for four, hold for four, exhale for six. Repeat for one minute and tell me what changes.',
        };
    }
    if (/sleep|insomnia|tired|exhausted/.test(lower)) {
        return {
            crisis: false,
            text: 'Your nervous system may be overloaded. Try a brief shutdown routine tonight: dim lights, no screens for ten minutes, and gentle breathing.',
        };
    }
    return {
        crisis: false,
        text: 'Thank you for sharing that with me. What feels heaviest right now, and what support would feel safest in this moment?',
    };
}
export function createVoiceRouter(getPrisma) {
    const router = Router();
    router.get('/session', (req, res) => {
        const userId = readUserId(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        return res.json({ turns: sessions.get(userId) ?? [] });
    });
    router.post('/respond', async (req, res) => {
        const userId = readUserId(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        const transcript = String(req.body?.transcript ?? '').trim();
        if (!transcript)
            return res.status(400).json({ error: 'empty_transcript' });
        if (transcript.length > 1200)
            return res.status(400).json({ error: 'transcript_too_long' });
        const turns = sessions.get(userId) ?? [];
        const userTurn = {
            id: `voice_user_${randomUUID()}`,
            role: 'user',
            text: transcript,
            createdAt: new Date().toISOString(),
        };
        const response = replyForVoice(transcript);
        const aiTurn = {
            id: `voice_ai_${randomUUID()}`,
            role: 'assistant',
            text: response.text,
            createdAt: new Date().toISOString(),
        };
        turns.push(userTurn, aiTurn);
        sessions.set(userId, turns);
        const prisma = getPrisma();
        if (prisma) {
            try {
                await prisma.emotionAnalysis.create({
                    data: {
                        sessionId: `${userId}:voice`,
                        primaryEmotions: response.crisis ? ['distressed'] : ['neutral'],
                        secondaryEmotions: [],
                        themes: ['voice_therapy'],
                        possibleCoreIssue: 'voice_session',
                        intensity: response.crisis ? 'crisis' : 'medium',
                        messageCount: turns.filter((t) => t.role === 'user').length,
                    },
                });
            }
            catch {
                // Non-blocking analytics persistence.
            }
        }
        return res.status(201).json({
            userTurn,
            assistantTurn: aiTurn,
            crisis: response.crisis,
        });
    });
    router.get('/summary', (req, res) => {
        const userId = readUserId(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        const turns = sessions.get(userId) ?? [];
        const userTurns = turns.filter((t) => t.role === 'user');
        const themes = userTurns.some((t) => /sleep|insomnia|tired/.test(t.text.toLowerCase()))
            ? ['sleep']
            : userTurns.some((t) => /anxious|panic|stress/.test(t.text.toLowerCase()))
                ? ['anxiety']
                : ['general_support'];
        return res.json({
            summary: {
                turns: userTurns.length,
                themes,
                recommendation: themes[0] === 'anxiety'
                    ? 'Continue brief grounding cycles and reduce stimulant triggers late day.'
                    : themes[0] === 'sleep'
                        ? 'Prioritize sleep hygiene and a fixed wind-down routine this week.'
                        : 'Maintain daily reflective check-ins and supportive routines.',
            },
        });
    });
    return router;
}
//# sourceMappingURL=voice.js.map