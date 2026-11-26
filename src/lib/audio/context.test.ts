import { afterEach, describe, expect, it, vi } from "vitest";
import { closeAudioContext, getAudioContext } from "./context";
import { setMuted } from "./mute";

afterEach(() => { closeAudioContext(); setMuted(false); vi.unstubAllGlobals(); });
describe("lazy game audio", () => {
  it("does not construct audio while muted", () => {
    const constructor = vi.fn();
    vi.stubGlobal("AudioContext", constructor);
    setMuted(true);
    expect(getAudioContext()).toBeNull();
    expect(constructor).not.toHaveBeenCalled();
  });
  it("fails softly when audio construction is blocked", () => {
    vi.stubGlobal("AudioContext", class { constructor() { throw new Error("blocked"); } });
    expect(getAudioContext()).toBeNull();
  });
  it("reuses one context and silences already-playing effects on mute", () => {
    const setValue = vi.fn();
    const close = vi.fn(async () => {});
    let constructed = 0;
    vi.stubGlobal("AudioContext", class {
      state = "running";
      currentTime = 12;
      destination = {};
      constructor() { constructed += 1; }
      createGain() { return { gain: { value: 1, setValueAtTime: setValue }, connect: vi.fn() }; }
      close = close;
    });
    const first = getAudioContext();
    expect(first).not.toBeNull();
    expect(getAudioContext()).toBe(first);
    expect(constructed).toBe(1);
    setMuted(true);
    expect(setValue).toHaveBeenCalledWith(0, 12);
    expect(getAudioContext()).toBeNull();
    closeAudioContext();
    expect(close).toHaveBeenCalledTimes(1);
  });
});