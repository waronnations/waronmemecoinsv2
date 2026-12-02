import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Atom, Volume2, VolumeX } from "lucide-react";
import locketReactorAsset from "@/assets/locket-reactor.jpg.asset.json";
import { ActionButton } from "@/components/ActionButton";
import { playAirlockOpen, playHeartbeat } from "@/lib/sounds";
import { haptic } from "@/lib/telegram";

const TERMINAL_LINES = [
  "[ CLASSIFIED // LOCKET PROTOCOL v1.0 ]",
  "This is where it all begins. And where it all ends.",
  "100 MEMECOINS ENTER // ONLY ONE SURVIVES",
] as const;

export const INTRO_LINES = [...TERMINAL_LINES];

const ORBIT_JETTONS = [
  { symbol: "$LOCKET", tone: "text-neon-cyan border-neon-cyan/60", angle: 0 },
  { symbol: "$WARDOG", tone: "text-neon-amber border-neon-amber/60", angle: 51 },
  { symbol: "$AMMO", tone: "text-neon-green border-neon-green/60", angle: 103 },
  { symbol: "$ARSENAL", tone: "text-neon-amber border-neon-amber/60", angle: 154 },
  { symbol: "TON", tone: "text-neon-cyan border-neon-cyan/60", angle: 206 },
  { symbol: "DOGE", tone: "text-neon-amber border-neon-amber/60", angle: 257 },
  { symbol: "PEPE", tone: "text-neon-green border-neon-green/60", angle: 309 },
] as const;

/** Living Locket Reactor Intro: pulsing heart, orbiting Jettons, CRT lore, reduced-motion safe. */
export function IntroSequence({ onDone }: { onDone: () => void }) {
  const reduced = useReducedMotion();
  const [pulseSound, setPulseSound] = useState(false);
  const [orbitDeg, setOrbitDeg] = useState(0);
  const [typedChars, setTypedChars] = useState(reduced ? TERMINAL_LINES[1].length : 0);

  // Typewriter decrypt on the main tagline
  useEffect(() => {
    if (reduced) {
      setTypedChars(TERMINAL_LINES[1].length);
      return;
    }
    const timer = window.setInterval(() => {
      setTypedChars((c) => {
        if (c >= TERMINAL_LINES[1].length) {
          window.clearInterval(timer);
          return c;
        }
        return c + 1;
      });
    }, 32);
    return () => window.clearInterval(timer);
  }, [reduced]);

  // Smooth 3D orbital precession for the floating Jetton tokens
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      setOrbitDeg((d) => (d + dt * 0.022) % 360);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  // Synced double-systole heartbeat audio + haptics when user enables ambient pulse
  useEffect(() => {
    if (!pulseSound || reduced) return;
    const beat = () => {
      playHeartbeat();
      haptic("medium");
      window.setTimeout(() => haptic("light"), 190);
    };
    beat();
    const id = window.setInterval(beat, 1850);
    return () => window.clearInterval(id);
  }, [pulseSound, reduced]);

  function enterWarRoom() {
    playAirlockOpen();
    haptic("heavy");
    onDone();
  }

  return (
    <section role="dialog" aria-modal="true" aria-label="Locket Protocol Intro" className="locket-stage fixed inset-0 z-[100] overflow-y-auto bg-background">
      <div className="intro-scan" aria-hidden />
      <div className="relative mx-auto flex min-h-dvh max-w-lg flex-col justify-between gap-4 px-5 py-5">
        <header className="relative z-20 flex items-center justify-between gap-2">
          <span className="hud-chip inline-flex items-center gap-1.5 text-neon-cyan">
            <Atom className="h-3.5 w-3.5" /> LOCKET PROTOCOL v1.0
          </span>
          <div className="flex items-center gap-1.5">
            <ActionButton
              type="button"
              aria-label={pulseSound ? "Mute reactor heartbeat" : "Enable reactor heartbeat"}
              onClick={() => setPulseSound((v) => !v)}
              className="min-h-9 border-border bg-background/70 px-2.5 text-[10px] font-black uppercase text-neon-cyan"
            >
              {pulseSound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-muted-foreground" />}
              Pulse
            </ActionButton>
            <ActionButton onClick={onDone} className="min-h-9 border-transparent bg-background/70 px-2.5 text-[10px] font-black uppercase text-muted-foreground">
              Skip
            </ActionButton>
          </div>
        </header>

        {/* Centerpiece: Living Locket Reactor + Orbiting Jettons */}
        <div className="relative mx-auto my-auto flex aspect-square w-full max-w-[20rem] items-center justify-center">
          <div className="relative h-[16.5rem] w-[16.5rem] overflow-hidden rounded-full border border-neon-cyan/40 shadow-2xl">
            <motion.img
              src={locketReactorAsset.url}
              alt="The Locket Reactor Heart"
              className="h-full w-full object-cover"
              animate={reduced ? undefined : { scale: [1, 1.045, 1.015, 1.07, 1] }}
              transition={reduced ? undefined : { duration: 1.85, repeat: Infinity, ease: "easeInOut" }}
            />
            <div className="locket-heart-bloom" aria-hidden />
            <div className="locket-shockwave" aria-hidden />
            <div className="locket-shockwave locket-shockwave-delay" aria-hidden />
          </div>

          {/* 3D Gravitational Orbit of Jettons */}
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {ORBIT_JETTONS.map((token) => {
              const rad = ((token.angle + orbitDeg) * Math.PI) / 180;
              const x = Math.cos(rad) * 142;
              const y = Math.sin(rad) * 56;
              const depth = (Math.sin(rad) + 1) / 2; // 0 (back) -> 1 (front)
              const scale = 0.72 + depth * 0.36;
              const opacity = 0.42 + depth * 0.58;
              return (
                <span
                  key={token.symbol}
                  style={{
                    transform: `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(2)})`,
                    opacity: Number(opacity.toFixed(2)),
                    zIndex: depth > 0.5 ? 15 : 5,
                  }}
                  className={`absolute left-1/2 top-1/2 rounded-full border bg-background/85 px-2 py-0.5 font-mono text-[9px] font-black tracking-wider backdrop-blur-sm ${token.tone}`}
                >
                  {token.symbol}
                </span>
              );
            })}
          </div>
        </div>

        {/* Cinematic Terminal Copy & Primary CTA */}
        <div className="recruit-copy relative z-20 space-y-4 pb-3 text-center">
          <div className="space-y-1.5" aria-live="polite">
            <p className="font-mono text-[10px] font-bold tracking-widest text-neon-cyan">{TERMINAL_LINES[0]}</p>
            <h1 className="intro-glow text-3xl font-black uppercase tracking-tight text-foreground sm:text-4xl">
              WAR ON MEMECOINS
            </h1>
            <p className="mx-auto min-h-[2.5rem] max-w-xs font-mono text-xs leading-relaxed text-foreground">
              “{TERMINAL_LINES[1].slice(0, typedChars)}”
            </p>
            <p className="font-mono text-[10px] font-black uppercase tracking-widest text-neon-amber">
              {TERMINAL_LINES[2]}
            </p>
          </div>

          <ActionButton className="cta-deploy intro-cta min-h-12 w-full text-sm font-black uppercase tracking-wider" onClick={enterWarRoom}>
            Enter the War Room <ArrowRight className="h-4 w-4" />
          </ActionButton>
        </div>
      </div>
    </section>
  );
}
