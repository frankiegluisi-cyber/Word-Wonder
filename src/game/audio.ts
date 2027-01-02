let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended' || (sharedCtx.state as string) === 'interrupted') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/**
 * Synthesizes a warm marimba/bell note with a gentle 2nd harmonic shimmer
 * and clean exponential decay (no clicks, auto-disconnects nodes on stop).
 */
function playMarimbaNote(
  freq: number,
  durationSec: number,
  peakGain = 0.08,
  delaySec = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;

  // Fundamental body
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, now);
  gain1.gain.setValueAtTime(0.0001, now);
  gain1.gain.exponentialRampToValueAtTime(peakGain, now + 0.012);
  gain1.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc1.connect(gain1);
  gain1.connect(ctx.destination);

  // Soft wooden overtone bell shimmer
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2, now);
  gain2.gain.setValueAtTime(0.0001, now);
  gain2.gain.exponentialRampToValueAtTime(peakGain * 0.28, now + 0.008);
  gain2.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 0.45);
  osc2.connect(gain2);
  gain2.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + durationSec + 0.02);
  osc2.stop(now + durationSec + 0.02);
  osc1.onended = () => {
    osc1.disconnect();
    gain1.disconnect();
  };
  osc2.onended = () => {
    osc2.disconnect();
    gain2.disconnect();
  };
}

const PENTATONIC_HZ = [
  523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
];

/** Escalating harmonic marimba chime while dragging across letters */
export function playTraceStep(stepIndex: number, enabled: boolean): void {
  if (!enabled) return;
  const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, stepIndex));
  playMarimbaNote(PENTATONIC_HZ[idx], 0.16, 0.058);
}

/** Richer ascending chord when a valid word locks in (lifts pitch on combo streaks!) */
export function playWordFound(enabled: boolean, combo = 1): void {
  if (!enabled) return;
  const pitchLift = Math.pow(1.06, Math.min(3, Math.max(0, combo - 1)));
  playMarimbaNote(523.25 * pitchLift, 0.24, 0.075, 0);
  playMarimbaNote(659.25 * pitchLift, 0.26, 0.075, 0.055);
  playMarimbaNote(783.99 * pitchLift, 0.32, 0.085, 0.11);
  if (combo >= 2) {
    playMarimbaNote(1046.5 * pitchLift, 0.36, 0.08, 0.165);
  }
}

/** Soft dull wood tap on invalid swipe release */
export function playWrongSwipe(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(195, now);
  osc.frequency.exponentialRampToValueAtTime(135, now + 0.09);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.11);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
}

export function playBonusWord(enabled: boolean): void {
  if (!enabled) return;
  playMarimbaNote(880, 0.2, 0.068, 0);
  playMarimbaNote(1174.66, 0.28, 0.078, 0.07);
}

/** Sparkling golden arpeggio for discovering the stage's Secret Golden Word */
export function playSecretGoldenWord(enabled: boolean): void {
  if (!enabled) return;
  const notes = [659.25, 783.99, 987.77, 1318.51, 1567.98];
  notes.forEach((hz, i) => {
    playMarimbaNote(hz, 0.35, 0.078, i * 0.06);
  });
}

export function playWhisperChime(enabled: boolean): void {
  if (!enabled) return;
  playMarimbaNote(698.46, 0.26, 0.06, 0);
  playMarimbaNote(1046.5, 0.32, 0.058, 0.08);
}

export function playStageClearFanfare(enabled: boolean): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  notes.forEach((hz, i) => {
    playMarimbaNote(hz, 0.38, 0.082, i * 0.08);
  });
}

export function playUiTap(enabled: boolean): void {
  if (!enabled) return;
  playMarimbaNote(440, 0.08, 0.04);
}

/** Crystalline ascending bell note for staggered 1–3 star reveal */
export function playStarPop(starIndex: 1 | 2 | 3, enabled: boolean): void {
  if (!enabled) return;
  const baseHz = starIndex === 1 ? 783.99 : starIndex === 2 ? 987.77 : 1318.51;
  playMarimbaNote(baseHz, 0.28, 0.075, 0);
  playMarimbaNote(baseHz * 1.5, 0.24, 0.04, 0.035);
}

/** Rich harmonic triumph chord for 3-star perfection */
export function playThreeStarTriumph(enabled: boolean): void {
  if (!enabled) return;
  const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
  chord.forEach((hz, i) => {
    playMarimbaNote(hz, 0.44, 0.072, i * 0.055);
  });
}

/** Bright shimmering overtone when hitting x3 or x4 combo streaks */
export function playComboMilestone(combo: number, enabled: boolean): void {
  if (!enabled || combo < 3) return;
  const lift = combo >= 4 ? 1.12 : 1;
  playMarimbaNote(880 * lift, 0.22, 0.055, 0);
  playMarimbaNote(1318.51 * lift, 0.28, 0.06, 0.05);
}

/** Warm golden treasure arpeggio when opening a Star Milestone Chest */
export function playMilestoneChestOpen(enabled: boolean): void {
  if (!enabled) return;
  const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
  notes.forEach((hz, i) => {
    playMarimbaNote(hz, 0.36, 0.076, i * 0.065);
  });
}

/** Crisp harmonic coin-clink chime when flying coin sparks land in the HUD badge */
export function playCoinClink(enabled: boolean, pitchStep = 0): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const lift = Math.pow(1.06, Math.min(6, Math.max(0, pitchStep)));
  const now = ctx.currentTime;
  const fundamentalHz = 1318.51 * lift;

  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(fundamentalHz, now);
  osc1.frequency.exponentialRampToValueAtTime(fundamentalHz * 1.12, now + 0.028);
  gain1.gain.setValueAtTime(0.0001, now);
  gain1.gain.exponentialRampToValueAtTime(0.048, now + 0.005);
  gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
  osc1.connect(gain1);
  gain1.connect(ctx.destination);

  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(fundamentalHz * 2, now);
  gain2.gain.setValueAtTime(0.0001, now);
  gain2.gain.exponentialRampToValueAtTime(0.024, now + 0.004);
  gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
  osc2.connect(gain2);
  gain2.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + 0.21);
  osc2.stop(now + 0.13);
  osc1.onended = () => {
    osc1.disconnect();
    gain1.disconnect();
  };
  osc2.onended = () => {
    osc2.disconnect();
    gain2.disconnect();
  };
}

/**
 * Kid-friendly soft spoken word reader via Web Speech API (cleanly guarded).
 */
export function speakWordSafely(word: string, enabled: boolean): void {
  if (!enabled) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word.toLowerCase());
    utterance.rate = 0.92;
    utterance.pitch = 1.06;
    utterance.volume = 0.85;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Gracefully ignore restricted or unavailable speech engines
  }
}

export function cancelSpeechSafely(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
