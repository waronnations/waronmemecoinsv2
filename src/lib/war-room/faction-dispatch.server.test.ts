import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ generate: vi.fn(), snapshot: vi.fn(), limit: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({
  generateResponse: mocks.generate,
  GatewayError: class extends Error {},
}));
vi.mock("./snapshot.server", () => ({ warRoomSnapshot: mocks.snapshot }));
vi.mock("@/lib/rate-limit.server", () => ({ assertRateLimit: mocks.limit }));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  mocks.snapshot.mockResolvedValue({ error: null, dispatch: { headline: "Front report", lines: ["$DOGS holds ground."] } });
  mocks.generate.mockResolvedValue({ output: [{ type: "message", content: [{ type: "output_text", text: '{"headline":"Pack report","lines":["$DOGS holds ground."]}' }] }] });
});

describe("shared faction dispatch generation", () => {
  it("coalesces parallel callers and caches the result", async () => {
    const { getFactionDispatch } = await import("./faction-dispatch.server");
    const results = await Promise.all([getFactionDispatch("wardog"), getFactionDispatch("wardog")]);
    expect(results[0]?.source).toBe("ai");
    expect(results[0]).toEqual(results[1]);
    await getFactionDispatch("wardog");
    expect(mocks.generate).toHaveBeenCalledTimes(1);
    expect(mocks.limit).toHaveBeenCalledWith("faction-dispatch:global", 12, 600_000);
  });
  it("does not infer when the factual market feed is unavailable", async () => {
    mocks.snapshot.mockResolvedValue({ error: "offline", dispatch: { headline: "No intel", lines: ["Scouts are out."] } });
    const { getFactionDispatch } = await import("./faction-dispatch.server");
    expect((await getFactionDispatch("frog")).source).toBe("fallback");
    expect(mocks.generate).not.toHaveBeenCalled();
  });
  it("pauses inference after a spending denial across factions", async () => {
    const { GatewayError } = await import("@lovable.dev/ai-gateway");
    mocks.generate.mockRejectedValue(Object.assign(new (GatewayError as unknown as new (message: string) => Error)("denied"), { httpStatus: 402 }));
    const { getFactionDispatch } = await import("./faction-dispatch.server");
    expect((await getFactionDispatch("frog")).source).toBe("fallback");
    expect((await getFactionDispatch("warcat")).source).toBe("fallback");
    expect(mocks.generate).toHaveBeenCalledTimes(1);
  });
});