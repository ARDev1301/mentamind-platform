import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { verifySessionToken } from '../jwt.js';
import { COOKIE } from './auth.js';
import { displayNameByUser, memoryFlags, memoryLikes, memoryPosts, memoryReplies } from '../state/communityState.js';
const MAX_POST_LEN = 400;
const MAX_REPLY_LEN = 280;
function readAuth(req) {
    const raw = req.cookies?.[COOKIE];
    if (typeof raw === 'string') {
        const payload = verifySessionToken(raw);
        if (payload) {
            return {
                userId: payload.userId,
                displayName: `${payload.identity.name} ${payload.identity.number}`.trim(),
            };
        }
    }
    const headerUser = req.header('x-user-id');
    const headerDisplay = req.header('x-display-name');
    return {
        userId: typeof headerUser === 'string' && headerUser.trim() ? headerUser.trim() : null,
        displayName: typeof headerDisplay === 'string' && headerDisplay.trim() ? headerDisplay.trim() : null,
    };
}
function publicName(userId) {
    const known = displayNameByUser.get(userId);
    if (known)
        return known;
    return `Member-${userId.slice(0, 6)}`;
}
function hasBlockedPhrase(input) {
    const text = input.toLowerCase();
    return ['kill yourself', 'kys', 'hate you', 'worthless'].some((token) => text.includes(token));
}
function createId(prefix) {
    return `${prefix}_${randomUUID()}`;
}
export function createCommunityRouter(getPrisma) {
    const router = Router();
    router.get('/posts', async (req, res) => {
        const { userId } = readAuth(req);
        const prisma = getPrisma();
        if (!prisma) {
            const posts = [...memoryPosts]
                .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
                .map((p) => ({
                id: p.id,
                body: p.content,
                authorId: p.authorId,
                author: publicName(p.authorId),
                createdAt: p.createdAt,
                likes: p.likes,
                replyCount: p.replyCount,
                likedByMe: userId ? memoryLikes.get(p.id)?.has(userId) ?? false : false,
            }));
            return res.json({ posts });
        }
        const posts = await prisma.post.findMany({
            orderBy: { createdAt: 'desc' },
            take: 100,
        });
        const likedPostIds = userId
            ? await prisma.postLike.findMany({
                where: { userId },
                select: { postId: true },
            })
            : [];
        const likedSet = new Set(likedPostIds.map((x) => x.postId));
        return res.json({
            posts: posts.map((p) => ({
                id: p.id,
                body: p.content,
                authorId: p.authorId,
                author: publicName(p.authorId),
                createdAt: p.createdAt.toISOString(),
                likes: p.likes,
                replyCount: p.replyCount,
                likedByMe: likedSet.has(p.id),
            })),
        });
    });
    router.post('/posts', async (req, res) => {
        const { userId, displayName } = readAuth(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        if (displayName)
            displayNameByUser.set(userId, displayName);
        const body = String(req.body?.body ?? '').trim();
        if (!body)
            return res.status(400).json({ error: 'empty_body' });
        if (body.length > MAX_POST_LEN)
            return res.status(400).json({ error: 'post_too_long' });
        if (hasBlockedPhrase(body))
            return res.status(422).json({ error: 'blocked_content' });
        const prisma = getPrisma();
        if (!prisma) {
            const post = {
                id: createId('post'),
                content: body,
                authorId: userId,
                createdAt: new Date().toISOString(),
                likes: 0,
                replyCount: 0,
            };
            memoryPosts.push(post);
            return res.status(201).json({
                post: {
                    id: post.id,
                    body: post.content,
                    authorId: post.authorId,
                    author: publicName(post.authorId),
                    createdAt: post.createdAt,
                    likes: 0,
                    replyCount: 0,
                    likedByMe: false,
                },
            });
        }
        const created = await prisma.post.create({
            data: { content: body, authorId: userId },
        });
        return res.status(201).json({
            post: {
                id: created.id,
                body: created.content,
                authorId: created.authorId,
                author: publicName(created.authorId),
                createdAt: created.createdAt.toISOString(),
                likes: created.likes,
                replyCount: created.replyCount,
                likedByMe: false,
            },
        });
    });
    router.post('/posts/:id/like', async (req, res) => {
        const { userId } = readAuth(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        const postId = req.params.id;
        const prisma = getPrisma();
        if (!prisma) {
            const post = memoryPosts.find((p) => p.id === postId);
            if (!post)
                return res.status(404).json({ error: 'post_not_found' });
            const likedSet = memoryLikes.get(postId) ?? new Set();
            const already = likedSet.has(userId);
            if (already) {
                likedSet.delete(userId);
                post.likes = Math.max(0, post.likes - 1);
            }
            else {
                likedSet.add(userId);
                post.likes += 1;
            }
            memoryLikes.set(postId, likedSet);
            return res.json({ likes: post.likes, likedByMe: !already });
        }
        const post = await prisma.post.findUnique({ where: { id: postId } });
        if (!post)
            return res.status(404).json({ error: 'post_not_found' });
        const existing = await prisma.postLike.findUnique({
            where: { postId_userId: { postId, userId } },
        });
        if (existing) {
            const [, updatedPost] = await prisma.$transaction([
                prisma.postLike.delete({ where: { postId_userId: { postId, userId } } }),
                prisma.post.update({
                    where: { id: postId },
                    data: { likes: { decrement: 1 } },
                }),
            ]);
            return res.json({ likes: Math.max(0, updatedPost.likes), likedByMe: false });
        }
        const [, updatedPost] = await prisma.$transaction([
            prisma.postLike.create({ data: { postId, userId } }),
            prisma.post.update({
                where: { id: postId },
                data: { likes: { increment: 1 } },
            }),
        ]);
        return res.json({ likes: updatedPost.likes, likedByMe: true });
    });
    router.get('/posts/:id/replies', async (req, res) => {
        const postId = req.params.id;
        const prisma = getPrisma();
        if (prisma) {
            const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
            if (!post)
                return res.status(404).json({ error: 'post_not_found' });
            const replies = await prisma.postReply.findMany({
                where: { postId },
                orderBy: { createdAt: 'asc' },
            });
            return res.json({
                replies: replies.map((r) => ({
                    id: r.id,
                    postId: r.postId,
                    authorId: r.authorId,
                    author: publicName(r.authorId),
                    body: r.body,
                    createdAt: r.createdAt.toISOString(),
                })),
            });
        }
        const replies = memoryReplies
            .filter((r) => r.postId === postId)
            .sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt))
            .map((r) => ({
            id: r.id,
            postId: r.postId,
            authorId: r.authorId,
            author: publicName(r.authorId),
            body: r.body,
            createdAt: r.createdAt,
        }));
        return res.json({ replies });
    });
    router.post('/posts/:id/replies', async (req, res) => {
        const { userId, displayName } = readAuth(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        if (displayName)
            displayNameByUser.set(userId, displayName);
        const postId = req.params.id;
        const body = String(req.body?.body ?? '').trim();
        if (!body)
            return res.status(400).json({ error: 'empty_body' });
        if (body.length > MAX_REPLY_LEN)
            return res.status(400).json({ error: 'reply_too_long' });
        const prisma = getPrisma();
        if (prisma) {
            const post = await prisma.post.findUnique({ where: { id: postId } });
            if (!post)
                return res.status(404).json({ error: 'post_not_found' });
            const [reply] = await prisma.$transaction([
                prisma.postReply.create({
                    data: {
                        postId,
                        authorId: userId,
                        body,
                    },
                }),
                prisma.post.update({
                    where: { id: postId },
                    data: { replyCount: { increment: 1 } },
                }),
            ]);
            return res.status(201).json({
                reply: {
                    id: reply.id,
                    postId: reply.postId,
                    authorId: reply.authorId,
                    author: publicName(reply.authorId),
                    body: reply.body,
                    createdAt: reply.createdAt.toISOString(),
                },
            });
        }
        else {
            const post = memoryPosts.find((p) => p.id === postId);
            if (!post)
                return res.status(404).json({ error: 'post_not_found' });
            post.replyCount += 1;
            const reply = {
                id: createId('reply'),
                postId,
                authorId: userId,
                body,
                createdAt: new Date().toISOString(),
            };
            memoryReplies.push(reply);
            return res.status(201).json({
                reply: {
                    id: reply.id,
                    postId: reply.postId,
                    authorId: reply.authorId,
                    author: publicName(reply.authorId),
                    body: reply.body,
                    createdAt: reply.createdAt,
                },
            });
        }
    });
    router.post('/posts/:id/flag', async (req, res) => {
        const { userId } = readAuth(req);
        if (!userId)
            return res.status(401).json({ error: 'not_authenticated' });
        const postId = req.params.id;
        const reason = String(req.body?.reason ?? 'other').trim().slice(0, 120);
        if (!reason)
            return res.status(400).json({ error: 'invalid_reason' });
        const prisma = getPrisma();
        if (prisma) {
            const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
            if (!post)
                return res.status(404).json({ error: 'post_not_found' });
            await prisma.contentFlag.create({
                data: {
                    postId,
                    reporterId: userId,
                    reason,
                    status: 'open',
                },
            });
        }
        else {
            memoryFlags.push({
                id: createId('flag'),
                postId,
                userId,
                reason,
                createdAt: new Date().toISOString(),
                status: 'open',
            });
        }
        return res.status(201).json({ ok: true });
    });
    return router;
}
//# sourceMappingURL=community.js.map