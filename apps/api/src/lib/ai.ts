import Groq from "groq-sdk";
import createError from "http-errors";
import type { z } from "zod";
import { env } from "../config/env";

const groq = env.GROQ_API_KEY
  ? new Groq({ apiKey: env.GROQ_API_KEY, timeout: 20_000, maxRetries: 1 })
  : null;

/** False when no GROQ_API_KEY is configured; AI features then report "unavailable". */
export const isAiEnabled = groq !== null;

export const MODELS = {
  quality: env.GROQ_MODEL_QUALITY,
  fast: env.GROQ_MODEL_FAST,
} as const;

export interface JsonCompletion<T extends z.ZodType> {
  schema: T;
  system: string;
  user: string;
  model?: keyof typeof MODELS;
  maxTokens?: number;
  temperature?: number;
}

/**
 * Ask the model for a JSON object and validate it with Zod. Malformed output
 * gets one retry; anything still invalid (or an API failure) becomes a 502/503
 * that's safe to show. Model output is only ever used as validated data.
 */
export async function completeJson<T extends z.ZodType>({
  schema,
  system,
  user,
  model = "fast",
  maxTokens = 700,
  temperature = 0.3,
}: JsonCompletion<T>): Promise<z.output<T>> {
  if (!groq) throw createError(503, "AI features are not configured", { code: "AI_DISABLED" });

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await groq.chat.completions.create({
        model: MODELS[model],
        temperature,
        max_completion_tokens: maxTokens,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      });
      const text = response.choices[0]?.message.content ?? "";
      return schema.parse(JSON.parse(text));
    } catch (err) {
      lastError = err;
      // Rate limits and auth problems won't fix themselves on an immediate retry.
      if (err instanceof Groq.APIError && err.status !== undefined && err.status !== 500) break;
    }
  }

  if (lastError instanceof Groq.APIError && lastError.status === 429) {
    throw createError(503, "The AI assistant is busy. Try again in a minute.", { code: "AI_BUSY" });
  }
  console.error("AI completion failed", lastError);
  throw createError(502, "The AI assistant couldn't answer just now", { code: "AI_UNAVAILABLE" });
}

/** Clip user-written text before it goes into a prompt. */
export function clip(text: string, max: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}
