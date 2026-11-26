import { isMuted, onMuteChange } from "./mute";

let context: AudioContext | null = null;
let output: GainNode | null = null;
let unsubscribe: (() => void) | null = null;
let onVisibility: (() => void) | null = null;

/** One lazy, fail-soft effects context. No audio starts before a user gesture. */
export function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined" || isMuted() || document.hidden) return null;
  try {
    if (!context || context.state === "closed") {
      const Constructor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Constructor) return null;
      context = new Constructor();
      output = context.createGain();
      output.gain.value = 1;
      output.connect(context.destination);
      unsubscribe = onMuteChange((muted) => {
        if (context && output) output.gain.setValueAtTime(muted ? 0 : 1, context.currentTime);
      });
      onVisibility = () => {
        if (document.hidden) void context?.suspend().catch(() => {});
        // Foreground resume is deferred to the next gesture.
      };
      document.addEventListener("visibilitychange", onVisibility);
    }
    if (context.state === "suspended") void context.resume().catch(() => {});
    return context;
  } catch {
    return null;
  }
}

export function audioOutput(ctx: AudioContext): AudioNode {
  return ctx === context && output ? output : ctx.destination;
}

export function closeAudioContext() {
  unsubscribe?.();
  unsubscribe = null;
  if (onVisibility) document.removeEventListener("visibilitychange", onVisibility);
  onVisibility = null;
  if (context && context.state !== "closed") void context.close().catch(() => {});
  context = null;
  output = null;
}