import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

/**
 * Validates `req.body` against a Zod schema. On success the body is replaced
 * with the parsed (trimmed, normalised, unknown-keys-stripped) data; on
 * failure it responds 400 with per-field messages:
 *
 *   { "error": "Validation failed",
 *     "fields": { "message": "Message must be at least 10 characters" } }
 */
export function validateBody(schema: z.ZodType) {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body ?? {});
        if (!result.success) {
            const fields: Record<string, string> = {};
            for (const issue of result.error.issues) {
                const key = issue.path.length ? issue.path.join('.') : '_root';
                fields[key] ??= issue.message;
            }
            return res.status(400).json({ error: 'Validation failed', fields });
        }
        req.body = result.data;
        next();
    };
}
