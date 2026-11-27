import { describe, expect, it } from "vitest";
import { buildFactionFallbackDispatch, buildFactionPrompt, parseFactionDispatch } from "./faction-dispatch";

const SAMPLE = {
  headline: "$DOGS commands the battlefield",
  lines: ["$DOGS holds the most ground on the front.", "Whale reinforcement: $12K on $REDO."],
};

describe("faction-voice dispatch", () => {
  it("builds a prompt scoped to the faction voice and public intel", () => {
    const prompt = buildFactionPrompt("warcat", SAMPLE);
    expect(prompt.instructions).toContain("Feline Cabal");
    expect(prompt.instructions).toContain("Never invent numbers");
    expect(prompt.input).toContain("$DOGS commands the battlefield");
  });

  it("parses valid JSON responses into an AI-attributed dispatch", () => {
    const out = parseFactionDispatch(
      '```json\n{"headline":"Claws out on the front","lines":["$DOGS owns the ridge.","$12K whale just stepped into $REDO."]}\n```',
      "warcat",
      SAMPLE,
    );
    expect(out.source).toBe("ai");
    expect(out.factionName).toBe("Feline Cabal");
    expect(out.headline).toBe("Claws out on the front");
    expect(out.lines).toHaveLength(2);
  });

  it("falls back cleanly on invalid or empty output", () => {
    const fallback = buildFactionFallbackDispatch("frog", SAMPLE);
    expect(parseFactionDispatch("not json", "frog", SAMPLE)).toEqual(fallback);
    expect(parseFactionDispatch('{"headline":"","lines":[]}', "frog", SAMPLE)).toEqual(fallback);
  });
});