// src/lib/sounds.ts
import { getAudioContext as getCtx, audioOutput } from "@/lib/audio/context";

/** Soft click / UI feedback */
export function playClick() {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(audioOutput(c));
  osc.type = "sine";
  osc.frequency.value = 420;
  gain.gain.setValueAtTime(0.04, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.08);
  osc.start();
  osc.stop(c.currentTime + 0.08);
}

/** Merge sound — scales with tier */
export function playMerge(tier: number) {
  const c = getCtx();
  if (!c) return;

  const base = 160 + tier * 35;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(audioOutput(c));
  osc.type = "square";
  osc.frequency.setValueAtTime(base, c.currentTime);
  osc.frequency.exponentialRampToValueAtTime(base * 1.6, c.currentTime + 0.12);
  gain.gain.setValueAtTime(0.07 + tier * 0.012, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.18);
  osc.start();
  osc.stop(c.currentTime + 0.18);

  // Soft second harmonic for higher tiers
  if (tier >= 3) {
    const osc2 = c.createOscillator();
    const gain2 = c.createGain();
    osc2.connect(gain2);
    gain2.connect(audioOutput(c));
    osc2.type = "triangle";
    osc2.frequency.value = base * 1.5;
    gain2.gain.setValueAtTime(0.03, c.currentTime);
    gain2.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.2);
    osc2.start();
    osc2.stop(c.currentTime + 0.2);
  }
}

/** Legendary / T5 sacrifice */
export function playLegendary() {
  const c = getCtx();
  if (!c) return;
  const notes = [180, 240, 320, 420];
  notes.forEach((f, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(audioOutput(c));
    osc.type = "sawtooth";
    osc.frequency.value = f;
    const t = c.currentTime + i * 0.07;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.09, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.start(t);
    osc.stop(t + 0.35);
  });
}

/** Rank-up fanfare */
export function playRankUp() {
  const c = getCtx();
  if (!c) return;
  const notes = [220, 277, 330, 440, 554];
  notes.forEach((f, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(audioOutput(c));
    osc.type = "triangle";
    osc.frequency.value = f;
    const t = c.currentTime + i * 0.11;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.start(t);
    osc.stop(t + 0.45);
  });
}

/** Heavy impact (nuke / rank cinematic) */
export function playHeavyImpact() {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(audioOutput(c));
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(80, c.currentTime);
  osc.frequency.exponentialRampToValueAtTime(30, c.currentTime + 0.4);
  gain.gain.setValueAtTime(0.18, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.45);
  osc.start();
  osc.stop(c.currentTime + 0.45);
}

/**
 * Hybrid T5×T5 clash — layered boom when the nuke shroom appears.
 * Noise crack + sub thump + bright sting (works on Telegram / mobile).
 */
export function playNukeExplosion() {
  const c = getCtx();
  if (!c) return;
  const t0 = c.currentTime;

  // --- 1) Filtered noise burst (crack / debris) ---
  const duration = 0.9;
  const bufferSize = Math.floor(c.sampleRate * duration);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    const env = Math.pow(1 - i / bufferSize, 2.2);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const noise = c.createBufferSource();
  noise.buffer = buffer;
  const noiseFilter = c.createBiquadFilter();
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.setValueAtTime(1200, t0);
  noiseFilter.frequency.exponentialRampToValueAtTime(180, t0 + 0.55);
  noiseFilter.Q.value = 0.7;
  const noiseGain = c.createGain();
  noiseGain.gain.setValueAtTime(0.0001, t0);
  noiseGain.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(audioOutput(c));
  noise.start(t0);
  noise.stop(t0 + duration);

  // --- 2) Sub boom (body of the blast) ---
  const sub = c.createOscillator();
  const subGain = c.createGain();
  sub.type = "sine";
  sub.frequency.setValueAtTime(90, t0);
  sub.frequency.exponentialRampToValueAtTime(28, t0 + 0.7);
  subGain.gain.setValueAtTime(0.0001, t0);
  subGain.gain.exponentialRampToValueAtTime(0.55, t0 + 0.025);
  subGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95);
  sub.connect(subGain);
  subGain.connect(audioOutput(c));
  sub.start(t0);
  sub.stop(t0 + 1.0);

  // --- 3) Mid growl ---
  const mid = c.createOscillator();
  const midGain = c.createGain();
  mid.type = "sawtooth";
  mid.frequency.setValueAtTime(140, t0);
  mid.frequency.exponentialRampToValueAtTime(45, t0 + 0.45);
  midGain.gain.setValueAtTime(0.0001, t0);
  midGain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.03);
  midGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
  mid.connect(midGain);
  midGain.connect(audioOutput(c));
  mid.start(t0);
  mid.stop(t0 + 0.55);

  // --- 4) Bright sting (impact snap) ---
  const snap = c.createOscillator();
  const snapGain = c.createGain();
  snap.type = "triangle";
  snap.frequency.setValueAtTime(880, t0);
  snap.frequency.exponentialRampToValueAtTime(220, t0 + 0.12);
  snapGain.gain.setValueAtTime(0.0001, t0);
  snapGain.gain.exponentialRampToValueAtTime(0.1, t0 + 0.01);
  snapGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
  snap.connect(snapGain);
  snapGain.connect(audioOutput(c));
  snap.start(t0);
  snap.stop(t0 + 0.2);
}

/** Claim / reward collect */
export function playClaim() {
  const c = getCtx();
  if (!c) return;
  const notes = [520, 680, 860];
  notes.forEach((f, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(audioOutput(c));
    osc.type = "sine";
    osc.frequency.value = f;
    const t = c.currentTime + i * 0.06;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.07, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.start(t);
    osc.stop(t + 0.22);
  });
}

/** Error / blocked action */
export function playError() {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(audioOutput(c));
  osc.type = "square";
  osc.frequency.value = 110;
  gain.gain.setValueAtTime(0.06, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.2);
  osc.start();
  osc.stop(c.currentTime + 0.2);
}

/** Incoming transmission — two short radio chirps */
export function playTransmission() {
  const c = getCtx();
  if (!c) return;
  [880, 1320].forEach((f, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(audioOutput(c));
    osc.type = "square";
    osc.frequency.value = f;
    const t = c.currentTime + i * 0.09;
    gain.gain.setValueAtTime(0.025, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.start(t);
    osc.stop(t + 0.08);
  });
}

/** Radiation alarm — falling siren sweep */
export function playAlarm() {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(audioOutput(c));
  osc.type = "sawtooth";
  const t = c.currentTime;
  osc.frequency.setValueAtTime(720, t);
  osc.frequency.exponentialRampToValueAtTime(240, t + 0.45);
  gain.gain.setValueAtTime(0.035, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
  osc.start(t);
  osc.stop(t + 0.5);
}

function tone(c: AudioContext, freq: number, start: number, dur: number, type: OscillatorType, vol: number) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + start);
  gain.gain.setValueAtTime(0.0001, c.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  osc.connect(gain);
  gain.connect(audioOutput(c));
  osc.start(c.currentTime + start);
  osc.stop(c.currentTime + start + dur + 0.02);
}

/** Sector captured: rising radio lock + flag chime. */
export function playSectorCapture() {
  const c = getCtx();
  if (!c) return;
  tone(c, 330, 0, 0.12, "square", 0.04);
  tone(c, 495, 0.1, 0.12, "square", 0.04);
  tone(c, 660, 0.2, 0.35, "triangle", 0.07);
  tone(c, 990, 0.24, 0.3, "sine", 0.03);
}

/** Victory fanfare: brass-ish major arpeggio. */
export function playVictoryFanfare() {
  const c = getCtx();
  if (!c) return;
  const notes = [392, 523.25, 659.25, 783.99];
  notes.forEach((f, i) => tone(c, f, i * 0.13, i === notes.length - 1 ? 0.7 : 0.16, "sawtooth", 0.035));
  tone(c, 196, 0.39, 0.7, "triangle", 0.05);
  tone(c, 1046.5, 0.45, 0.5, "sine", 0.025);
}

/** Soft tent ambience cue (rest start). */
export function playTentRest() {
  const c = getCtx();
  if (!c) return;
  tone(c, 261.63, 0, 0.6, "sine", 0.04);
  tone(c, 329.63, 0.15, 0.6, "sine", 0.03);
}

/** Euphoric major-9th swell for major combat wins and absorptions. */
export function playBigWin() {
  const c = getCtx();
  if (!c) return;
  const notes = [261.63, 329.63, 392, 493.88, 587.33, 783.99];
  notes.forEach((f, i) => tone(c, f, i * 0.075, i === notes.length - 1 ? 0.65 : 0.22, "triangle", 0.055));
  tone(c, 130.81, 0.08, 0.75, "sine", 0.07);
}

/** Low descending tactical sting for failed strikes or heavy losses. */
export function playBigLoss() {
  const c = getCtx();
  if (!c) return;
  tone(c, 220, 0, 0.18, "sawtooth", 0.045);
  tone(c, 185, 0.14, 0.22, "sawtooth", 0.045);
  tone(c, 130.81, 0.3, 0.45, "triangle", 0.06);
}

/** Living Locket double-systole sub-bass heartbeat thud. */
export function playHeartbeat() {
  const c = getCtx();
  if (!c) return;
  const t0 = c.currentTime;
  [
    { offset: 0, startFreq: 62, endFreq: 34, vol: 0.14, dur: 0.16 },
    { offset: 0.19, startFreq: 72, endFreq: 36, vol: 0.18, dur: 0.22 },
  ].forEach(({ offset, startFreq, endFreq, vol, dur }) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, t0 + offset);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + offset + dur);
    gain.gain.setValueAtTime(0.0001, t0 + offset);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + dur);
    osc.connect(gain);
    gain.connect(audioOutput(c));
    osc.start(t0 + offset);
    osc.stop(t0 + offset + dur + 0.02);
  });
}

/** War Room airlock seal release + ascending power lock. */
export function playAirlockOpen() {
  const c = getCtx();
  if (!c) return;
  tone(c, 180, 0, 0.14, "sawtooth", 0.04);
  tone(c, 360, 0.08, 0.16, "triangle", 0.055);
  tone(c, 540, 0.16, 0.28, "triangle", 0.065);
  tone(c, 810, 0.22, 0.35, "sine", 0.04);
}
