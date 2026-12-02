import { z } from 'zod';
import { FeedbackType } from '../../generated/prisma/client/enums.js';

/**
 * Public widget submission. The widget validates the same rules client-side
 * (widget/src/schema.ts) for instant feedback; these checks are the ones that
 * count, since anyone can POST to the public endpoint directly.
 */
export const submitFeedbackSchema = z.object({
    projectKey: z.string({ message: 'Project key is required' }).trim().min(1, 'Project key is required').max(64, 'Invalid project key'),
    type: z.enum(FeedbackType, { message: 'Please select a feedback type' }),
    message: z
        .string({ message: 'Message is required' })
        .trim()
        .min(10, 'Message must be at least 10 characters')
        .max(5000, 'Message must be at most 5000 characters'),
    // Optional fields: empty strings are stored as null rather than "".
    userName: z
        .string()
        .trim()
        .max(100, 'Name must be at most 100 characters')
        .optional()
        .transform((v) => v || undefined),
    userEmail: z
        .union([z.literal(''), z.string().trim().max(254).pipe(z.email('Invalid email address'))])
        .optional()
        .transform((v) => v || undefined),
});

export type SubmitFeedbackInput = z.infer<typeof submitFeedbackSchema>;

export const createProjectSchema = z.object({
    name: z
        .string({ message: 'Project name is required' })
        .trim()
        .min(1, 'Project name is required')
        .max(100, 'Project name must be at most 100 characters'),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
