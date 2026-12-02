// widget/src/schema.ts
// Client-side checks for instant feedback. The server enforces the same rules
// (server/src/validation/schemas.ts); keep the two in sync.
import { z } from "zod";

export const feedbackSchema = z.object({
    userName: z.string().trim().max(100, "Name must be at most 100 characters").optional(),
    userEmail: z.string().trim().max(254).email("Invalid email address").optional().or(z.literal("")),
    type: z.enum(["BUG", "FEATURE", "OTHER"], {
        message: "Please select a feedback type",
    }),
    message: z.string().trim()
        .min(10, "Message must be at least 10 characters")
        .max(5000, "Message must be at most 5000 characters"),
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;
