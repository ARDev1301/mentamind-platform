import { verifySessionToken } from './jwt.js';
import { COOKIE } from './routes/auth.js';
function readPayload(req) {
    const raw = req.cookies?.[COOKIE];
    if (typeof raw !== 'string')
        return null;
    return verifySessionToken(raw);
}
export function requireSession(req, res, next) {
    const payload = readPayload(req);
    if (!payload) {
        res.status(401).json({ error: 'not_authenticated' });
        return;
    }
    req.session = payload;
    next();
}
export function requireRole(...roles) {
    return (req, res, next) => {
        const payload = req.session ?? readPayload(req);
        if (!payload) {
            res.status(401).json({ error: 'not_authenticated' });
            return;
        }
        if (!roles.includes(payload.role)) {
            res.status(403).json({ error: 'forbidden' });
            return;
        }
        req.session = payload;
        next();
    };
}
//# sourceMappingURL=authz.js.map