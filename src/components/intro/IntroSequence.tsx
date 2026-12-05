import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Atom, Volume2, VolumeX } from "lucide-react";
import locketReactorAsset from "@/assets/locket-reactor.jpg.asset.json";
import { ActionButton } from "@/components/ActionButton";
import { playAirlockOpen, playHeartbeat } from "@/lib/sounds";
import { haptic } from "@/lib/telegram";
import { SeasonLiveHook } from "@/components/citadel/SeasonLiveHook";

const TERMINAL_LINES = [
  "[ CLASSIFIED // LOCKET PROTOCOL v1.0 ]",
  "This is where it all begins. And where it all ends.",
  "100 MEMECOINS ENTER // ONLY ONE SURVIVES",
] as const;

export const INTRO_LINES = [...TERMINAL_LINES];

const ORBIT_JETTONS = [
  { symbol: "$LOCKET", tone: "reactor-orbit-core", angle: 0, core: true },
  { symbol: "GRAM", tone: "reactor-orbit-core", angle: 120, core: true },
  { symbol: "USD₮", tone: "reactor-orbit-vault", angle: 240, core: true },
  { symbol: "DOGE", tone: "reactor-orbit-target", angle: 60, core: false },
  { symbol: "PEPE", tone: "reactor-orbit-target", angle: 180, core: false },
  { symbol: "NOT", tone: "reactor-orbit-target", angle: 300, core: false },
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
      setOrbitDeg((d) => (d + dt * 0.003) % 360);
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
      <div className="reactor-radar" aria-hidden />
      <div className="reactor-intro-layout relative mx-auto flex min-h-dvh w-full max-w-7xl flex-col items-center gap-3 px-4 py-4 sm:px-8 sm:py-6">
        <header className="relative z-20 grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-bold text-neon-cyan">
            <Atom className="h-3.5 w-3.5" /> LOCKET PROTOCOL v1.0
          </span>
          <div className="flex items-center gap-1.5">
            <ActionButton
              type="button"
              aria-label={pulseSound ? "Mute reactor heartbeat" : "Enable reactor heartbeat"}
              onClick={() => setPulseSound((v) => !v)}
              className="min-h-10 border-border bg-background/70 px-2.5 text-xs font-black uppercase text-neon-cyan"
            >
              {pulseSound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-muted-foreground" />}
              Pulse
            </ActionButton>
            <ActionButton onClick={onDone} className="min-h-10 border-transparent bg-background/70 px-2.5 text-xs font-black uppercase text-muted-foreground">
              Skip
            </ActionButton>
          </div>
        </header>

        {/* Centerpiece: Living Locket Reactor + Orbiting Jettons */}
        <div className="reactor-art-stage relative mx-auto flex shrink-0 items-center justify-center">
          <div className="reactor-art relative">
            <motion.img
              src={locketReactorAsset.url}
              alt="The Locket Reactor Heart"
              className="block h-auto w-full object-contain"
              animate={reduced ? undefined : { filter: ["brightness(1)", "brightness(1.12)", "brightness(1)"] }}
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
              // Superellipse keeps the entire orbit outside the rectangular artwork.
              const x = Math.sign(Math.cos(rad)) * Math.pow(Math.abs(Math.cos(rad)), 0.25) * 40;
              const y = Math.sign(Math.sin(rad)) * Math.pow(Math.abs(Math.sin(rad)), 0.25) * 48;
              return (
                <span
                  key={token.symbol}
                  style={{
                    left: `${50 + x}%`,
                    top: `${50 + y}%`,
                    transform: "translate(-50%, -50%)",
                  }}
                  className={`reactor-orbit-chip absolute border px-2.5 py-1.5 font-mono text-xs font-black ${token.tone}`}
                >
                  {token.symbol}{!token.core && <span className="block text-center text-[10px] font-medium">TARGET</span>}
                </span>
              );
            })}
          </div>
        </div>

        {/* Cinematic Terminal Copy & Primary CTA */}
        <div className="recruit-copy relative z-20 w-full max-w-2xl space-y-3 pb-3 text-center">
          <div className="space-y-2">
            <h1 className="intro-glow text-2xl font-black uppercase text-foreground sm:text-4xl">
              WAR ON MEMECOINS
            </h1>
            <p className="mx-auto min-h-10 max-w-lg font-mono text-sm leading-relaxed text-foreground">
              “{TERMINAL_LINES[1].slice(0, typedChars)}”
            </p>
            <p className="font-mono text-xs font-black uppercase text-muted-foreground">
              {TERMINAL_LINES[2]}
            </p>
          </div>
          <SeasonLiveHook />
          <ActionButton className="cta-deploy intro-cta min-h-12 w-full text-sm font-black uppercase tracking-wider" onClick={enterWarRoom}>
            Enter the War Room <ArrowRight className="h-4 w-4" />
          </ActionButton>
        </div>
      </div>
    </section>
  );
}
