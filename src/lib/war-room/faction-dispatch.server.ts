import { GatewayError, generateResponse } from "@lovable.dev/ai-gateway";
import type { RaceId } from "@/lib/factions/races";
import { assertRateLimit } from "@/lib/rate-limit.server";
import { warRoomSnapshot } from "./snapshot.server";
import {
  buildFactionFallbackDispatch,
  buildFactionPrompt,
  parseFactionDispatch,
  type FactionDispatch,
} from "./faction-dispatch";

const CACHE_TTL_MS = 10 * 60_000;
const cache = new Map<RaceId, { at: number; value: FactionDispatch }>();
const inflight = new Map<RaceId, Promise<FactionDispatch>>();
let gatewayPaused = false;

function extractResponseText(output: unknown): string {
  if (!Array.isArray(output)) return "";
  const parts: string[] = [];
  for (const item of output) {
    if (!item || typeof item !== "object") continue;
    const record = item as { type?: unknown; content?: unknown };
    if (record.type !== "message" || !Array.isArray(record.content)) continue;
    for (const block of record.content) {
      if (!block || typeof block !== "object") continue;
      const textBlock = block as { type?: unknown; text?: unknown };
      if (textBlock.type === "output_text" && typeof textBlock.text === "string") {
        parts.push(textBlock.text);
      }
    }
  }
  return parts.join("\n").trim();
}

export function getFactionDispatch(raceId: RaceId): Promise<FactionDispatch> {
  const now = Date.now();
  const hit = cache.get(raceId);
  if (hit && now - hit.at < CACHE_TTL_MS) return Promise.resolve(hit.value);
  const running = inflight.get(raceId);
  if (running) return running;
  const request = generateFactionDispatch(raceId, now).finally(() => inflight.delete(raceId));
  inflight.set(raceId, request);
  return request;
}

async function generateFactionDispatch(raceId: RaceId, now: number): Promise<FactionDispatch> {
  const snapshot = await warRoomSnapshot(now);
  const base = snapshot.dispatch;
  const fallback = buildFactionFallbackDispatch(raceId, base);
  if (gatewayPaused || snapshot.error) return fallback;

  try {
    assertRateLimit("faction-dispatch:global", 12, CACHE_TTL_MS);
    const { instructions, input } = buildFactionPrompt(raceId, base);
    const res = await generateResponse({
      model: "openai/gpt-6-astra",
      instructions,
      input,
      max_output_tokens: 1200,
      reasoning: { effort: "low" },
    });
    const text = extractResponseText(res.output);
    const dispatch = parseFactionDispatch(text, raceId, base);
    cache.set(raceId, { at: now, value: dispatch });
    return dispatch;
  } catch (err) {
    if (err instanceof GatewayError) {
      console.warn("[faction-dispatch] gateway fallback", err.code, err.httpStatus);
      if (err.httpStatus === 402 || err.httpStatus === 403 || err.outcome === "unknown" || err.code === "configuration_error" || err.code === "authentication_error") gatewayPaused = true;
    }
    cache.set(raceId, { at: now, value: fallback });
    return fallback;
  }
}