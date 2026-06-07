/**
 * EcoBuzz\lib\validation.ts
 * Input validation and sanitization utilities.
 *
 * Why this matters:
 * Every API route that accepts user input must validate it before
 * passing it to an LLM or database. Without validation:
 *   - A user could send a 50MB string to the chat route, crashing the process
 *   - Prompt injection attacks ("Ignore previous instructions…") could
 *     manipulate the LLM into leaking system prompts or behaving unexpectedly
 *   - Malformed data could cause unhandled runtime errors
 *
 * All schemas use Zod for runtime validation with TypeScript inference.
 */

import { z } from "zod";

// ── Shared constraints ────────────────────────────────────────────────────────

const MAX_CHAT_MESSAGE = 2000;   // characters
const MAX_HEADLINE     = 1000;   // characters for sentiment input
const MAX_PDF_MB       = 10;     // MB for bond PDF uploads
const MAX_PDF_BYTES    = MAX_PDF_MB * 1024 * 1024;

// ── Schemas ───────────────────────────────────────────────────────────────────

/** Chat message sent from the frontend */
export const ChatRequestSchema = z.object({
  message: z
    .string()
    .min(1, "Message cannot be empty")
    .max(MAX_CHAT_MESSAGE, `Message must be under ${MAX_CHAT_MESSAGE} characters`)
    .transform(sanitizeText),
  sessionId: z.string().uuid("Invalid session ID").optional(),
});

/** Sentiment analysis request */
export const SentimentRequestSchema = z.object({
  text: z
    .string()
    .min(10, "Please provide at least 10 characters")
    .max(MAX_HEADLINE, `Input must be under ${MAX_HEADLINE} characters`)
    .transform(sanitizeText),
});

/** Bond analysis — file metadata validated before the buffer is processed */
export const BondFileSchema = z.object({
  name: z.string().min(1),
  type: z.literal("application/pdf", { errorMap: () => ({ message: "Only PDF files are accepted" }) }),
  size: z
    .number()
    .max(MAX_PDF_BYTES, `PDF must be under ${MAX_PDF_MB} MB`),
});

export type ChatRequest      = z.infer<typeof ChatRequestSchema>;
export type SentimentRequest = z.infer<typeof SentimentRequestSchema>;
export type BondFile         = z.infer<typeof BondFileSchema>;

// ── Sanitization helpers ──────────────────────────────────────────────────────

/**
 * Strip characters that are meaningless or dangerous in LLM prompts.
 * We remove null bytes, excessive whitespace, and basic HTML tags.
 * We do NOT strip angle brackets entirely — the LLM may need to discuss code.
 */
function sanitizeText(input: string): string {
  return input
    .replace(/\0/g, "")                        // null bytes
    .replace(/<script[\s\S]*?<\/script>/gi, "") // script tags
    .replace(/\s{3,}/g, "  ")                  // collapse runs of whitespace
    .trim();
}

/**
 * Guard against naive prompt injection in chat messages.
 * Detects common injection patterns and flags them.
 * The API route logs the attempt but still processes the message
 * (the system prompt itself is hardened to resist injection).
 */
export function detectPromptInjection(text: string): boolean {
  const patterns = [
    /ignore\s+(all\s+)?previous\s+instructions/i,
    /you\s+are\s+now\s+a/i,
    /pretend\s+you\s+(are|were)/i,
    /system\s*:\s*you/i,
    /\[system\]/i,
    /override\s+your/i,
    /jailbreak/i,
  ];
  return patterns.some((p) => p.test(text));
}

/**
 * Validate a Zod schema and return typed data or a 400 error payload.
 */
export function validate<T>(
  schema: z.ZodType<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(data);
  if (result.success) return { success: true, data: result.data };
  const message = result.error.issues.map((i) => i.message).join("; ");
  return { success: false, error: message };
}
