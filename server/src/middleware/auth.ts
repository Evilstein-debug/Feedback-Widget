import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/userService.js';
import jwt from 'jsonwebtoken';

// Extend Express Request type
declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                email: string;
            };
        }
    }
}

/*
 * Attaches `req.user` when the request carries a valid Bearer token signed by
 * the Sayback site (HS256 with the shared JWT_SECRET). Requests without an
 * Authorization header pass through unauthenticated; controllers and
 * `requireUser` decide whether that's allowed. A malformed or invalid token
 * is always rejected.
 */
export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return next();
    }

    const match = /^Bearer\s+(\S+)$/i.exec(authHeader);
    if (!match) {
        return res.status(401).json({ error: 'Invalid Authentication Token' });
    }
    const token = match[1];

    // Fail closed: without a secret we can't verify anything, so we must not
    // trust the token. (server.ts also refuses to start without it.)
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        console.error('Auth: JWT_SECRET is not set; rejecting authenticated request.');
        return res.status(500).json({ error: 'Server authentication is not configured' });
    }

    let decoded: jwt.JwtPayload;
    try {
        const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
        if (typeof payload === 'string') throw new Error('Unexpected token payload');
        decoded = payload;
    } catch (error) {
        // Log only the failure reason, never the token.
        console.warn('Auth: token verification failed:', error instanceof Error ? error.message : 'unknown error');
        return res.status(401).json({ error: 'Invalid Authentication Token' });
    }

    try {
        const userEmail = typeof decoded.email === 'string' ? decoded.email : undefined;
        if (!userEmail) {
            return res.status(401).json({ error: 'Invalid Authentication Token' });
        }
        const userId = (decoded.sub || decoded.id || userEmail) as string;
        const user = await UserService.ensureUser(userId, userEmail, (decoded.name as string) || 'User');
        req.user = { id: user.id, email: user.email };
        next();
    } catch (error) {
        console.error('Auth: failed to load user:', error instanceof Error ? error.message : 'unknown error');
        return res.status(500).json({ error: 'Failed to authenticate' });
    }
};

/**
 * Rejects requests that authMiddleware couldn't attach a user to. Use it
 * before body validation so unauthenticated callers get 401, not field errors.
 */
export const requireUser = (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
};
