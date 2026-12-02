// widget/src/schema.ts
// Mirrors the form schema in client/components/feedback-widget.tsx so
// validation messages match the Sayback site.
import { z } from "zod";

export const feedbackSchema = z.object({
    userName: z.string().optional(),
    userEmail: z.string().email("Invalid email address").optional().or(z.literal("")),
    type: z.enum(["BUG", "FEATURE", "OTHER"], {
        message: "Please select a feedback type",
    }),
    message: z.string().min(10, "Message must be at least 10 characters"),
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;
