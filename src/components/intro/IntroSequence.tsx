import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Crosshair, Shield, Swords } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { playTransmission, playSectorCapture } from "@/lib/sounds";
import putyaCold from "@/assets/putya/putya-cold.webp";
import putyaSassy from "@/assets/putya/putya-sassy.webp";
import putyaDoting from "@/assets/putya/putya-doting.webp";

const SCENES = [
  { badge: "Incoming transmission", title: "War On Memecoins", line: "The memecoin apocalypse has begun. Only one champion survives.", image: putyaCold, icon: Crosshair },
  { badge: "Command briefing", title: "Your army. Your call.", line: "Putya is on comms. The Syndicates are mobilizing. Every coin has a side.", image: putyaSassy, icon: Swords },
  { badge: "Deployment ready", title: "Hold the line.", line: "The Coin Board awaits, recruit. Real strikes stay in your wallet’s hands.", image: putyaDoting, icon: Shield },
] as const;
export const INTRO_LINES = SCENES.map((scene) => scene.line);

/** First-time briefing; skippable, gesture-driven, and reduced-motion safe. */
export function IntroSequence({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const reduced = useReducedMotion();
  const scene = SCENES[step] ?? SCENES[0];
  const Icon = scene.icon;
  const last = step === SCENES.length - 1;
  return (
    <section role="dialog" aria-modal="true" aria-label="Recruit briefing" className="recruit-briefing fixed inset-0 z-[100] overflow-y-auto bg-background">
      <AnimatePresence mode="wait">
        <motion.img key={scene.image} src={scene.image} alt="Putya, your field commander" className="recruit-portrait" initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.45 }} />
      </AnimatePresence>
      <div className="recruit-shade" aria-hidden />
      <div className="intro-scan" aria-hidden />
      <div className="relative mx-auto flex min-h-dvh max-w-lg flex-col justify-between gap-6 px-6 py-6">
        <header className="flex items-center justify-between gap-3">
          <span className="hud-chip inline-flex items-center gap-2 text-primary"><Icon className="h-4 w-4" /> {step + 1} / {SCENES.length}</span>
          <ActionButton onClick={onDone} className="border-transparent bg-background/70 text-muted-foreground">Skip briefing</ActionButton>
        </header>
        <div className="recruit-copy space-y-5 pb-4">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.3 }} className="min-h-40 space-y-3" aria-live="polite">
              <p className="hud-label text-primary">{scene.badge}</p>
              <h1 className="max-w-sm text-4xl font-black uppercase leading-tight text-foreground">{scene.title}</h1>
              <p className="max-w-sm text-sm leading-relaxed text-foreground">{scene.line}</p>
            </motion.div>
          </AnimatePresence>
          <div className="flex gap-2" aria-label={`Briefing ${step + 1} of ${SCENES.length}`}>
            {SCENES.map((_, i) => <span key={i} className={`h-1 flex-1 ${i <= step ? "bg-primary" : "bg-border"}`} />)}
          </div>
          <ActionButton className="cta-deploy min-h-12 w-full text-sm uppercase" onClick={() => {
            if (last) { playSectorCapture(); onDone(); }
            else { playTransmission(); setStep((value) => value + 1); }
          }}>{last ? "Deploy to Coin Board" : "Continue transmission"}<ArrowRight className="h-4 w-4" /></ActionButton>
        </div>
      </div>
    </section>
  );
}
