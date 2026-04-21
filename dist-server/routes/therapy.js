import { Router } from 'express';
import { verifySessionToken } from '../jwt.js';
import { COOKIE } from './auth.js';
const memoryTherapists = [
    {
        id: 'therapist_1',
        name: 'Dr. Meera Sharma',
        specialization: 'Anxiety & Stress',
        bio: 'Clinical psychologist focused on stress and exam anxiety support.',
        hourlyRate: 1200,
    },
    {
        id: 'therapist_2',
        name: 'Dr. Arjun Rao',
        specialization: 'Relationship & Mood',
        bio: 'Therapist helping with emotional regulation and relationship strain.',
        hourlyRate: 1500,
    },
];
const now = new Date();
const memorySlots = Array.from({ length: 8 }).map((_, idx) => {
    const therapist = idx % 2 === 0 ? 'therapist_1' : 'therapist_2';
    const start = new Date(now.getTime() + (idx + 1) * 2 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 50 * 60 * 1000);
    return {
        id: `slot_${idx + 1}`,
        therapistId: therapist,
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        booked: false,
    };
});
const memoryAppointments = [];
function userIdFromCookie(req) {
    const raw = req.cookies?.[COOKIE];
    if (typeof raw !== 'string')
        return null;
    const payload = verifySessionToken(raw);
    return payload?.userId ?? null;
}
function seedStatus(prisma) {
    if (!prisma)
        return Promise.resolve();
    return prisma.$transaction(async (tx) => {
        const count = await tx.therapist.count();
        if (count > 0)
            return;
        for (const therapist of memoryTherapists) {
            const t = await tx.therapist.create({
                data: {
                    name: therapist.name,
                    specialization: therapist.specialization,
                    bio: therapist.bio,
                    hourlyRate: therapist.hourlyRate,
                    active: true,
                },
            });
            const candidateSlots = memorySlots.filter((s) => s.therapistId === therapist.id);
            for (const slot of candidateSlots) {
                await tx.therapistSlot.create({
                    data: {
                        therapistId: t.id,
                        startAt: new Date(slot.startAt),
                        endAt: new Date(slot.endAt),
                        booked: false,
                    },
                });
            }
        }
    });
}
export function createTherapyRouter(getPrisma) {
    const router = Router();
    router.get('/therapists', async (_req, res) => {
        const prisma = getPrisma();
        if (prisma) {
            await seedStatus(prisma);
            const therapists = await prisma.therapist.findMany({
                where: { active: true },
                orderBy: { name: 'asc' },
            });
            return res.json({
                therapists: therapists.map((t) => ({
                    id: t.id,
                    name: t.name,
                    specialization: t.specialization,
                    bio: t.bio,
                    hourlyRate: t.hourlyRate,
                })),
            });
        }
        return res.json({ therapists: memoryTherapists });
    });
    router.get('/therapists/:id/slots', async (req, res) => {
        const therapistId = req.params.id;
        const prisma = getPrisma();
        if (prisma) {
            const slots = await prisma.therapistSlot.findMany({
                where: { therapistId, booked: false, startAt: { gt: new Date() } },
                orderBy: { startAt: 'asc' },
                take: 20,
            });
            return res.json({
                slots: slots.map((s) => ({
                    id: s.id,
                    therapistId: s.therapistId,
                    startAt: s.startAt.toISOString(),
                    endAt: s.endAt.toISOString(),
                    booked: s.booked,
                })),
            });
        }
        return res.json({ slots: memorySlots.filter((s) => s.therapistId === therapistId && !s.booked) });
    });
    router.post('/appointments', async (req, res) => {
        const userId = userIdFromCookie(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        const body = req.body;
        const therapistId = String(body.therapistId ?? '').trim();
        const slotId = String(body.slotId ?? '').trim();
        const notes = String(body.notes ?? '').trim();
        if (!therapistId || !slotId)
            return res.status(400).json({ error: 'therapist_and_slot_required' });
        const prisma = getPrisma();
        if (prisma) {
            const slot = await prisma.therapistSlot.findUnique({ where: { id: slotId } });
            if (!slot || slot.therapistId !== therapistId || slot.booked)
                return res.status(409).json({ error: 'slot_unavailable' });
            const [appointment] = await prisma.$transaction([
                prisma.appointment.create({
                    data: {
                        userId,
                        therapistId,
                        slotId,
                        status: 'pending',
                        notes: notes || null,
                    },
                }),
                prisma.therapistSlot.update({ where: { id: slotId }, data: { booked: true } }),
            ]);
            return res.status(201).json({
                appointment: {
                    id: appointment.id,
                    userId: appointment.userId,
                    therapistId: appointment.therapistId,
                    slotId: appointment.slotId,
                    status: appointment.status,
                    createdAt: appointment.createdAt.toISOString(),
                },
            });
        }
        const slot = memorySlots.find((s) => s.id === slotId && s.therapistId === therapistId);
        if (!slot || slot.booked)
            return res.status(409).json({ error: 'slot_unavailable' });
        slot.booked = true;
        const appointment = {
            id: `appt_${Date.now()}`,
            userId,
            therapistId,
            slotId,
            status: 'pending',
            createdAt: new Date().toISOString(),
        };
        memoryAppointments.unshift(appointment);
        return res.status(201).json({ appointment });
    });
    router.post('/payments/intents', async (req, res) => {
        const userId = userIdFromCookie(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        const body = req.body;
        const appointmentId = String(body.appointmentId ?? '').trim();
        const amount = Number(body.amount ?? 0);
        if (!appointmentId || !Number.isFinite(amount) || amount <= 0)
            return res.status(400).json({ error: 'invalid_payload' });
        const prisma = getPrisma();
        if (prisma) {
            const appt = await prisma.appointment.findUnique({ where: { id: appointmentId } });
            if (!appt || appt.userId !== userId)
                return res.status(404).json({ error: 'appointment_not_found' });
            const intent = await prisma.paymentIntent.create({
                data: {
                    appointmentId,
                    amount,
                    currency: 'INR',
                    status: 'requires_payment',
                    providerRef: `demo_${Date.now()}`,
                },
            });
            return res.status(201).json({ paymentIntent: intent });
        }
        return res.status(201).json({
            paymentIntent: {
                id: `pay_${Date.now()}`,
                appointmentId,
                amount,
                currency: 'INR',
                status: 'requires_payment',
                providerRef: `demo_${Date.now()}`,
            },
        });
    });
    router.post('/payments/:id/confirm', async (req, res) => {
        const userId = userIdFromCookie(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        const intentId = req.params.id;
        const prisma = getPrisma();
        if (prisma) {
            const intent = await prisma.paymentIntent.findUnique({
                where: { id: intentId },
                include: { appointment: true },
            });
            if (!intent || intent.appointment.userId !== userId)
                return res.status(404).json({ error: 'payment_intent_not_found' });
            const [updatedIntent] = await prisma.$transaction([
                prisma.paymentIntent.update({
                    where: { id: intentId },
                    data: { status: 'succeeded' },
                }),
                prisma.appointment.update({
                    where: { id: intent.appointmentId },
                    data: { status: 'confirmed' },
                }),
            ]);
            return res.json({ paymentIntent: updatedIntent });
        }
        return res.json({ ok: true });
    });
    router.get('/appointments/me', async (req, res) => {
        const userId = userIdFromCookie(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        const prisma = getPrisma();
        if (prisma) {
            const appointments = await prisma.appointment.findMany({
                where: { userId },
                include: {
                    therapist: true,
                    slot: true,
                    payments: { orderBy: { createdAt: 'desc' }, take: 1 },
                },
                orderBy: { createdAt: 'desc' },
            });
            return res.json({
                appointments: appointments.map((a) => ({
                    id: a.id,
                    status: a.status,
                    createdAt: a.createdAt.toISOString(),
                    therapist: {
                        id: a.therapist.id,
                        name: a.therapist.name,
                        specialization: a.therapist.specialization,
                    },
                    slot: {
                        id: a.slot.id,
                        startAt: a.slot.startAt.toISOString(),
                        endAt: a.slot.endAt.toISOString(),
                    },
                    paymentStatus: a.payments[0]?.status ?? 'not_created',
                })),
            });
        }
        return res.json({
            appointments: memoryAppointments.filter((a) => a.userId === userId),
        });
    });
    return router;
}
//# sourceMappingURL=therapy.js.map