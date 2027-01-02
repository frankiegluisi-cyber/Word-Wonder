import type { MusicTrackId, SfxPackId } from './types';

let sharedCtx: AudioContext | null = null;
let noiseBufferCache: { ctx: AudioContext; buffer: AudioBuffer } | null = null;

interface MusicBus {
  generation: number;
  trackId: Exclude<MusicTrackId, 'none'>;
  gain: GainNode;
  filter: BiquadFilterNode;
  activeNodes: Set<AudioScheduledSourceNode>;
  intervalId: number | null;
  stopTimeoutId: number | null;
  cleanupTimeoutId: number | null;
  stopped: boolean;
  isPreview: boolean;
}

// Persistent desired background music state (independent of temporary pauses/previews)
let desiredBgmTrack: MusicTrackId = 'none';
let desiredBgmEnabled = false;

// Active buses
let bgmBus: MusicBus | null = null;
let previewBus: MusicBus | null = null;
let musicGeneration = 0;
let previewGeneration = 0;
let previewActive = false;

// Lifecycle state
let listenersAttached = false;
let isWindowBlurred = false;

function hasWindow(): boolean {
  return typeof window !== 'undefined';
}

function hasDocument(): boolean {
  return typeof document !== 'undefined';
}

function isPageActive(): boolean {
  if (hasDocument() && document.visibilityState === 'hidden') return false;
  if (isWindowBlurred) return false;
  return true;
}

function safeDisconnect(node: AudioNode | null | undefined): void {
  if (!node) return;
  try {
    node.disconnect();
  } catch {
    // Node may already be disconnected
  }
}

function safeStop(source: AudioScheduledSourceNode | null | undefined): void {
  if (!source) return;
  try {
    source.stop();
  } catch {
    // Source may have already stopped or not started
  }
}

function getCtx(): AudioContext | null {
  if (!hasWindow()) return null;
  ensureLifecycleListeners();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx || sharedCtx.state === 'closed') {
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

function tryResumeAndStartBgm(): void {
  if (!hasWindow()) return;
  if (!isPageActive() || !desiredBgmEnabled || desiredBgmTrack === 'none' || previewActive) {
    return;
  }
  const ctx = getCtx();
  if (!ctx) return;
  if (ctx.state === 'running') {
    startBgmIfNeeded(ctx);
    return;
  }
  if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
    ctx
      .resume()
      .then(() => {
        if (
          ctx.state === 'running' &&
          isPageActive() &&
          desiredBgmEnabled &&
          desiredBgmTrack !== 'none' &&
          !previewActive
        ) {
          startBgmIfNeeded(ctx);
        }
      })
      .catch(() => {});
  }
}

function handleUserGesture(): void {
  isWindowBlurred = false;
  if (desiredBgmEnabled && desiredBgmTrack !== 'none' && !previewActive && isPageActive()) {
    tryResumeAndStartBgm();
    return;
  }
  if (
    sharedCtx &&
    (sharedCtx.state === 'suspended' || (sharedCtx.state as string) === 'interrupted')
  ) {
    sharedCtx.resume().catch(() => {});
  }
}

function handleVisibilityChange(): void {
  if (!hasDocument()) return;
  if (document.visibilityState === 'hidden') {
    stopMusicPreviewInternal(false);
    pauseBgmForLifecycle();
  } else {
    isWindowBlurred = typeof document.hasFocus === 'function' ? !document.hasFocus() : false;
    if (isPageActive()) {
      tryResumeAndStartBgm();
    }
  }
}

function handleWindowBlur(): void {
  isWindowBlurred = true;
  stopMusicPreviewInternal(false);
  pauseBgmForLifecycle();
}

function handleWindowFocus(): void {
  isWindowBlurred = false;
  if (isPageActive()) {
    tryResumeAndStartBgm();
  }
}

function ensureLifecycleListeners(): void {
  if (listenersAttached || !hasWindow()) return;
  listenersAttached = true;
  window.addEventListener('pointerdown', handleUserGesture, { passive: true, capture: true });
  window.addEventListener('keydown', handleUserGesture, { passive: true, capture: true });
  window.addEventListener('blur', handleWindowBlur);
  window.addEventListener('focus', handleWindowFocus);
  if (hasDocument()) {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
}

function getSoftNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
  if (noiseBufferCache && noiseBufferCache.ctx === ctx) {
    return noiseBufferCache.buffer;
  }
  try {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.28));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Gentle smoothed noise for warm brush textures (no harsh digital hiss)
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.62 + white * 0.38;
      data[i] = last;
    }
    noiseBufferCache = { ctx, buffer };
    return buffer;
  } catch {
    return null;
  }
}

// ============================================================================
// Music Engine (5 cozy procedural loops, soft sine/triangle/filtered noise)
// ============================================================================

interface MusicTrackSpec {
  stepMs: number;
  totalSteps: number;
  masterGain: number;
  lowpassHz: number;
  lowpassQ: number;
}

const MUSIC_SPECS: Record<Exclude<MusicTrackId, 'none'>, MusicTrackSpec> = {
  'cozy-acoustic': {
    stepMs: 357,
    totalSteps: 32,
    masterGain: 0.055,
    lowpassHz: 1350,
    lowpassQ: 0.6,
  },
  'music-box-lullaby': {
    stepMs: 260,
    totalSteps: 24,
    masterGain: 0.048,
    lowpassHz: 2400,
    lowpassQ: 0.5,
  },
  'starlight-lofi': {
    stepMs: 416,
    totalSteps: 32,
    masterGain: 0.058,
    lowpassHz: 980,
    lowpassQ: 0.7,
  },
  'synthwave-drift': {
    stepMs: 340,
    totalSteps: 32,
    masterGain: 0.052,
    lowpassHz: 1150,
    lowpassQ: 0.9,
  },
  'forest-harp': {
    stepMs: 300,
    totalSteps: 32,
    masterGain: 0.05,
    lowpassHz: 2100,
    lowpassQ: 0.5,
  },
};

function trackNode(
  bus: MusicBus,
  source: AudioScheduledSourceNode,
  extraDisconnect: AudioNode[]
): void {
  if (bus.stopped) {
    safeDisconnect(source);
    extraDisconnect.forEach(safeDisconnect);
    return;
  }
  bus.activeNodes.add(source);
  source.onended = () => {
    bus.activeNodes.delete(source);
    safeDisconnect(source);
    extraDisconnect.forEach(safeDisconnect);
  };
}

function scheduleMusicTone(
  ctx: AudioContext,
  bus: MusicBus,
  opts: {
    type: 'sine' | 'triangle';
    freq: number;
    startTime: number;
    attackSec: number;
    durationSec: number;
    peak: number;
    detuneCents?: number;
    filterHz?: number;
    filterQ?: number;
  }
): void {
  if (bus.stopped || opts.peak <= 0.0002) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type;
  osc.frequency.setValueAtTime(opts.freq, opts.startTime);
  if (opts.detuneCents) {
    osc.detune.setValueAtTime(opts.detuneCents, opts.startTime);
  }

  const endTime = opts.startTime + opts.attackSec + opts.durationSec;
  gain.gain.setValueAtTime(0.0001, opts.startTime);
  gain.gain.linearRampToValueAtTime(opts.peak, opts.startTime + opts.attackSec);
  gain.gain.exponentialRampToValueAtTime(0.0001, endTime);

  const extraNodes: AudioNode[] = [gain];
  if (opts.filterHz) {
    const noteFilter = ctx.createBiquadFilter();
    noteFilter.type = 'lowpass';
    noteFilter.frequency.setValueAtTime(opts.filterHz, opts.startTime);
    noteFilter.Q.setValueAtTime(opts.filterQ ?? 0.7, opts.startTime);
    osc.connect(noteFilter);
    noteFilter.connect(gain);
    extraNodes.push(noteFilter);
  } else {
    osc.connect(gain);
  }
  gain.connect(bus.gain);

  trackNode(bus, osc, extraNodes);
  osc.start(opts.startTime);
  osc.stop(endTime + 0.03);
}

function scheduleSoftBrush(
  ctx: AudioContext,
  bus: MusicBus,
  startTime: number,
  durationSec: number,
  filterType: 'lowpass' | 'bandpass',
  freqHz: number,
  peak: number
): void {
  if (bus.stopped) return;
  const buffer = getSoftNoiseBuffer(ctx);
  if (!buffer) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freqHz, startTime);
  filter.Q.setValueAtTime(filterType === 'bandpass' ? 0.9 : 0.6, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(bus.gain);

  trackNode(bus, src, [filter, gain]);
  src.start(startTime);
  src.stop(startTime + durationSec + 0.02);
}

// Track 1: Cozy Acoustic — plucked nylon chords & gentle arpeggio (Cmaj7–Am7–Fmaj7–G6)
const ACOUSTIC_BARS = [
  { bass: 130.81, arp: [130.81, 196.0, 246.94, 329.63, 392.0, 329.63, 246.94, 196.0], top: 493.88 },
  { bass: 110.0, arp: [110.0, 164.81, 196.0, 261.63, 329.63, 261.63, 196.0, 164.81], top: 392.0 },
  { bass: 87.31, arp: [87.31, 130.81, 164.81, 220.0, 261.63, 220.0, 164.81, 130.81], top: 329.63 },
  { bass: 98.0, arp: [98.0, 146.83, 164.81, 246.94, 293.66, 246.94, 164.81, 146.83], top: 392.0 },
];

function playAcousticStep(ctx: AudioContext, bus: MusicBus, step: number, t: number): void {
  const barIdx = Math.floor(step / 8) % ACOUSTIC_BARS.length;
  const beat = step % 8;
  const bar = ACOUSTIC_BARS[barIdx];
  const noteFreq = bar.arp[beat];
  const accent = beat === 0 ? 1.0 : beat === 4 ? 0.85 : beat % 2 === 0 ? 0.72 : 0.56;

  // Warm plucked nylon string body (triangle filtered softly)
  scheduleMusicTone(ctx, bus, {
    type: 'triangle',
    freq: noteFreq,
    startTime: t,
    attackSec: 0.012,
    durationSec: beat === 0 ? 1.45 : 0.82,
    peak: 0.5 * accent,
    filterHz: 1150,
  });
  // Soft resonant sine undertone
  scheduleMusicTone(ctx, bus, {
    type: 'sine',
    freq: noteFreq,
    startTime: t,
    attackSec: 0.015,
    durationSec: beat === 0 ? 1.8 : 0.95,
    peak: 0.34 * accent,
  });

  // Gentle bass sustain + warm top melody note
  if (beat === 0) {
    scheduleMusicTone(ctx, bus, {
      type: 'sine',
      freq: bar.bass,
      startTime: t,
      attackSec: 0.03,
      durationSec: 2.5,
      peak: 0.42,
    });
  } else if (beat === 4) {
    scheduleMusicTone(ctx, bus, {
      type: 'sine',
      freq: bar.top,
      startTime: t,
      attackSec: 0.02,
      durationSec: 1.25,
      peak: 0.28,
    });
  }
}

// Track 2: Music Box Lullaby — delicate celesta bell arpeggio in gentle waltz (3/4)
const LULLABY_BARS = [
  { bass: 349.23, arp: [440.0, 523.25, 698.46, 880.0, 698.46, 523.25], chime: 1046.5 },
  { bass: 293.66, arp: [349.23, 440.0, 587.33, 698.46, 587.33, 440.0], chime: 880.0 },
  { bass: 233.08, arp: [293.66, 349.23, 466.16, 587.33, 466.16, 349.23], chime: 698.46 },
  { bass: 261.63, arp: [329.63, 392.0, 440.0, 659.25, 587.33, 523.25], chime: 783.99 },
];

function playLullabyStep(ctx: AudioContext, bus: MusicBus, step: number, t: number): void {
  const barIdx = Math.floor(step / 6) % LULLABY_BARS.length;
  const beat = step % 6;
  const bar = LULLABY_BARS[barIdx];
  const noteFreq = bar.arp[beat];
  const waltzAccent = beat === 0 ? 1.0 : beat === 2 || beat === 4 ? 0.68 : 0.48;

  // Pure music-box sine bell
  scheduleMusicTone(ctx, bus, {
    type: 'sine',
    freq: noteFreq,
    startTime: t,
    attackSec: 0.006,
    durationSec: beat === 0 ? 1.4 : 0.95,
    peak: 0.5 * waltzAccent,
  });
  // Delicate 2x sparkle harmonic
  scheduleMusicTone(ctx, bus, {
    type: 'sine',
    freq: noteFreq * 2,
    startTime: t,
    attackSec: 0.004,
    durationSec: 0.42,
    peak: 0.14 * waltzAccent,
  });

  if (beat === 0) {
    scheduleMusicTone(ctx, bus, {
      type: 'sine',
      freq: bar.bass,
      startTime: t,
      attackSec: 0.015,
      durationSec: 1.5,
      peak: 0.34,
    });
    scheduleMusicTone(ctx, bus, {
      type: 'sine',
      freq: bar.chime,
      startTime: t + 0.03,
      attackSec: 0.006,
      durationSec: 1.1,
      peak: 0.16,
    });
  }
}

// Track 3: Starlight Lo-Fi — warm mellow Rhodes pads + ultra-soft brush pulse
const LOFI_BARS = [
  { bass: 87.31, chord: [174.61, 220.0, 261.63, 329.63, 392.0], melody: [523.25, 440.0] },
  { bass: 82.41, chord: [164.81, 196.0, 246.94, 293.66, 392.0], melody: [493.88, 392.0] },
  { bass: 73.42, chord: [146.83, 174.61, 220.0, 261.63, 329.63], melody: [440.0, 349.23] },
  { bass: 65.41, chord: [130.81, 164.81, 196.0, 246.94, 293.66], melody: [392.0, 329.63] },
];

function playStarlightLofiStep(ctx: AudioContext, bus: MusicBus, step: number, t: number): void {
  const barIdx = Math.floor(step / 8) % LOFI_BARS.length;
  const beat = step % 8;
  const bar = LOFI_BARS[barIdx];

  // Lush mellow Rhodes pad chord swell on bar start
  if (beat === 0) {
    bar.chord.forEach((hz, idx) => {
      scheduleMusicTone(ctx, bus, {
        type: 'sine',
        freq: hz,
        startTime: t + idx * 0.018,
        attackSec: 0.14,
        durationSec: 3.1,
        peak: 0.18,
      });
      scheduleMusicTone(ctx, bus, {
        type: 'triangle',
        freq: hz,
        startTime: t + idx * 0.018,
        attackSec: 0.18,
        durationSec: 2.8,
        peak: 0.07,
        detuneCents: idx % 2 === 0 ? -4 : 4,
        filterHz: 780,
      });
    });
  }

  // Soft electric piano re-attack on off-beat
  if (beat === 5) {
    [bar.chord[1], bar.chord[3]].forEach((hz) => {
      scheduleMusicTone(ctx, bus, {
        type: 'sine',
        freq: hz,
        startTime: t,
        attackSec: 0.02,
        durationSec: 1.05,
        peak: 0.16,
      });
    });
  }

  // Warm sub bass pulse
  if (beat === 0 || beat === 4) {
    scheduleMusicTone(ctx, bus, {
      type: 'sine',
      freq: bar.bass,
      startTime: t,
      attackSec: 0.025,
      durationSec: beat === 0 ? 1.5 : 1.1,
      peak: beat === 0 ? 0.44 : 0.3,
    });
  }

  // Gentle twinkling starlight melody notes
  if (beat === 3) {
    scheduleMusicTone(ctx, bus, {
      type: 'sine',
      freq: bar.melody[0],
      startTime: t,
      attackSec: 0.016,
      durationSec: 0.9,
      peak: 0.2,
    });
  } else if (beat === 6) {
    scheduleMusicTone(ctx, bus, {
      type: 'sine',
      freq: bar.melody[1],
      startTime: t,
      attackSec: 0.02,
      durationSec: 0.85,
      peak: 0.16,
    });
  }

  // Ultra-soft low-passed brush rhythm pulse
  if (beat === 0 || beat === 4) {
    scheduleSoftBrush(ctx, bus, t, 0.13, 'lowpass', 360, 0.22);
  } else if (beat === 2 || beat === 6) {
    scheduleSoftBrush(ctx, bus, t, 0.09, 'bandpass', 1100, 0.09);
  } else if (beat === 7 && barIdx % 2 === 1) {
    scheduleSoftBrush(ctx, bus, t, 0.06, 'bandpass', 1400, 0.055);
  }
}

// Track 4: Synthwave Drift — dreamy detuned filtered triangle pads + warm pulse bass
const SYNTHWAVE_BARS = [
  {
    bass: 110.0,
    pad: [220.0, 261.63, 329.63, 392.0],
    arp: [329.63, 392.0, 440.0, 523.25, 493.88, 440.0, 392.0, 329.63],
  },
  {
    bass: 87.31,
    pad: [174.61, 220.0, 261.63, 329.63],
    arp: [261.63, 329.63, 349.23, 440.0, 392.0, 349.23, 329.63, 261.63],
  },
  {
    bass: 130.81,
    pad: [196.0, 246.94, 261.63, 329.63],
    arp: [392.0, 493.88, 523.25, 392.0, 329.63, 392.0, 493.88, 329.63],
  },
  {
    bass: 98.0,
    pad: [196.0, 246.94, 293.66, 329.63],
    arp: [293.66, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66],
  },
];

function playSynthwaveDriftStep(ctx: AudioContext, bus: MusicBus, step: number, t: number): void {
  const barIdx = Math.floor(step / 8) % SYNTHWAVE_BARS.length;
  const beat = step % 8;
  const bar = SYNTHWAVE_BARS[barIdx];

  // Gently detuned filtered triangle retro analog pad
  if (beat === 0) {
    bar.pad.forEach((hz) => {
      scheduleMusicTone(ctx, bus, {
        type: 'triangle',
        freq: hz,
        startTime: t,
        attackSec: 0.24,
        durationSec: 2.85,
        peak: 0.14,
        detuneCents: -6,
        filterHz: 920,
        filterQ: 0.9,
      });
      scheduleMusicTone(ctx, bus, {
        type: 'triangle',
        freq: hz,
        startTime: t,
        attackSec: 0.24,
        durationSec: 2.85,
        peak: 0.14,
        detuneCents: 6,
        filterHz: 920,
        filterQ: 0.9,
      });
    });
  }

  // Warm sine/triangle pulse bass
  const bassAccent = beat % 2 === 0 ? 0.34 : 0.22;
  scheduleMusicTone(ctx, bus, {
    type: 'sine',
    freq: bar.bass,
    startTime: t,
    attackSec: 0.015,
    durationSec: 0.27,
    peak: bassAccent,
  });
  scheduleMusicTone(ctx, bus, {
    type: 'triangle',
    freq: bar.bass,
    startTime: t,
    attackSec: 0.012,
    durationSec: 0.22,
    peak: bassAccent * 0.42,
    filterHz: 420,
  });

  // Dreamy soft drifting arpeggio shimmer
  scheduleMusicTone(ctx, bus, {
    type: 'sine',
    freq: bar.arp[beat],
    startTime: t,
    attackSec: 0.018,
    durationSec: 0.55,
    peak: beat % 2 === 0 ? 0.22 : 0.14,
  });
}

// Track 5: Forest Harp — airy pentatonic harp wave with soft echo harmonics
const HARP_BARS = [
  { root: 196.0, wave: [196.0, 246.94, 293.66, 392.0, 440.0, 493.88, 440.0, 293.66] },
  { root: 164.81, wave: [164.81, 196.0, 246.94, 293.66, 329.63, 392.0, 329.63, 246.94] },
  { root: 130.81, wave: [130.81, 196.0, 293.66, 329.63, 392.0, 440.0, 392.0, 293.66] },
  { root: 146.83, wave: [146.83, 220.0, 246.94, 293.66, 392.0, 440.0, 329.63, 246.94] },
];

function playForestHarpStep(ctx: AudioContext, bus: MusicBus, step: number, t: number): void {
  const barIdx = Math.floor(step / 8) % HARP_BARS.length;
  const beat = step % 8;
  const bar = HARP_BARS[barIdx];
  const noteFreq = bar.wave[beat];
  const accent = beat === 0 ? 0.92 : beat === 5 ? 0.85 : 0.65;

  // Airy harp pluck fundamental + gentle 2x triangle shimmer
  scheduleMusicTone(ctx, bus, {
    type: 'sine',
    freq: noteFreq,
    startTime: t,
    attackSec: 0.008,
    durationSec: 1.35,
    peak: 0.44 * accent,
  });
  scheduleMusicTone(ctx, bus, {
    type: 'triangle',
    freq: noteFreq * 2,
    startTime: t,
    attackSec: 0.006,
    durationSec: 0.52,
    peak: 0.14 * accent,
    filterHz: 1950,
  });

  // Soft woodland echo harmonics on wave peaks
  if (beat === 0 || beat === 3 || beat === 5) {
    scheduleMusicTone(ctx, bus, {
      type: 'sine',
      freq: noteFreq,
      startTime: t + 0.21,
      attackSec: 0.014,
      durationSec: 1.15,
      peak: 0.17 * accent,
    });
    scheduleMusicTone(ctx, bus, {
      type: 'sine',
      freq: noteFreq * 2,
      startTime: t + 0.42,
      attackSec: 0.016,
      durationSec: 0.8,
      peak: 0.075 * accent,
    });
  }

  // Gentle woodland drone root on bar start
  if (beat === 0) {
    scheduleMusicTone(ctx, bus, {
      type: 'sine',
      freq: bar.root,
      startTime: t,
      attackSec: 0.12,
      durationSec: 2.4,
      peak: 0.26,
    });
  }
}

function playMusicStep(ctx: AudioContext, bus: MusicBus, step: number): void {
  if (bus.stopped || ctx.state !== 'running') return;
  const t = ctx.currentTime + 0.025;
  switch (bus.trackId) {
    case 'cozy-acoustic':
      playAcousticStep(ctx, bus, step, t);
      break;
    case 'music-box-lullaby':
      playLullabyStep(ctx, bus, step, t);
      break;
    case 'starlight-lofi':
      playStarlightLofiStep(ctx, bus, step, t);
      break;
    case 'synthwave-drift':
      playSynthwaveDriftStep(ctx, bus, step, t);
      break;
    case 'forest-harp':
      playForestHarpStep(ctx, bus, step, t);
      break;
  }
}

function createMusicBus(
  ctx: AudioContext,
  trackId: Exclude<MusicTrackId, 'none'>,
  generation: number,
  isPreview: boolean
): MusicBus {
  const spec = MUSIC_SPECS[trackId];
  const musicMasterGain = ctx.createGain();
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(spec.lowpassHz, ctx.currentTime);
  lowpass.Q.setValueAtTime(spec.lowpassQ, ctx.currentTime);

  const targetGain = isPreview ? Math.min(0.072, spec.masterGain * 1.25) : spec.masterGain;
  const now = ctx.currentTime;
  musicMasterGain.gain.setValueAtTime(0.0001, now);
  musicMasterGain.gain.linearRampToValueAtTime(targetGain, now + (isPreview ? 0.065 : 0.09));

  musicMasterGain.connect(lowpass);
  lowpass.connect(ctx.destination);

  return {
    generation,
    trackId,
    gain: musicMasterGain,
    filter: lowpass,
    activeNodes: new Set(),
    intervalId: null,
    stopTimeoutId: null,
    cleanupTimeoutId: null,
    stopped: false,
    isPreview,
  };
}

function teardownBus(bus: MusicBus | null, fadeSec = 0.07): void {
  if (!bus || bus.stopped) return;
  bus.stopped = true;

  if (bus.intervalId !== null) {
    clearInterval(bus.intervalId);
    bus.intervalId = null;
  }
  if (bus.stopTimeoutId !== null) {
    clearTimeout(bus.stopTimeoutId);
    bus.stopTimeoutId = null;
  }

  const ctx = sharedCtx;
  if (ctx && ctx.state !== 'closed') {
    try {
      const now = ctx.currentTime;
      const g = bus.gain.gain;
      g.cancelScheduledValues(now);
      const currentVal = Number.isFinite(g.value) ? Math.max(0.0001, g.value) : 0.0001;
      g.setValueAtTime(currentVal, now);
      g.exponentialRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // Ignore Web Audio state errors during teardown
    }
  }

  const cleanupDelayMs = Math.ceil((fadeSec + 0.025) * 1000);
  if (hasWindow()) {
    bus.cleanupTimeoutId = window.setTimeout(() => {
      bus.cleanupTimeoutId = null;
      bus.activeNodes.forEach((src) => {
        safeStop(src);
        safeDisconnect(src);
      });
      bus.activeNodes.clear();
      safeDisconnect(bus.gain);
      safeDisconnect(bus.filter);
    }, cleanupDelayMs);
  } else {
    bus.activeNodes.forEach((src) => {
      safeStop(src);
      safeDisconnect(src);
    });
    bus.activeNodes.clear();
    safeDisconnect(bus.gain);
    safeDisconnect(bus.filter);
  }
}

function pauseBgmForLifecycle(): void {
  if (bgmBus) {
    teardownBus(bgmBus, 0.065);
    bgmBus = null;
  }
}

function startBgmIfNeeded(ctx: AudioContext): void {
  if (
    !hasWindow() ||
    !desiredBgmEnabled ||
    desiredBgmTrack === 'none' ||
    previewActive ||
    !isPageActive()
  ) {
    return;
  }
  if (bgmBus && !bgmBus.stopped && bgmBus.trackId === desiredBgmTrack) {
    return;
  }

  if (bgmBus) {
    teardownBus(bgmBus, 0.07);
    bgmBus = null;
  }

  const trackId = desiredBgmTrack;
  const spec = MUSIC_SPECS[trackId];
  const gen = ++musicGeneration;
  const bus = createMusicBus(ctx, trackId, gen, false);
  bgmBus = bus;

  let step = 0;
  playMusicStep(ctx, bus, step);
  step = (step + 1) % spec.totalSteps;

  bus.intervalId = window.setInterval(() => {
    if (bus.stopped || bgmBus !== bus || !isPageActive() || previewActive) return;
    if (!sharedCtx || sharedCtx.state !== 'running') return;
    playMusicStep(sharedCtx, bus, step);
    step = (step + 1) % spec.totalSteps;
  }, spec.stepMs);
}

/**
 * Sets the active background music loop and enabled state.
 * Smoothly crossfades (~70ms fade-out) on track changes or stops cleanly when disabled/'none'.
 */
export function setBackgroundMusic(trackId: MusicTrackId, enabled: boolean): void {
  desiredBgmTrack = trackId;
  desiredBgmEnabled = enabled && trackId !== 'none';

  if (!hasWindow()) return;
  ensureLifecycleListeners();

  if (!desiredBgmEnabled) {
    if (bgmBus) {
      teardownBus(bgmBus, 0.07);
      bgmBus = null;
    }
    return;
  }

  if (previewActive || !isPageActive()) {
    return;
  }

  tryResumeAndStartBgm();
}

/** Stops background music cleanly with a gentle fade-out. */
export function stopBackgroundMusic(): void {
  desiredBgmEnabled = false;
  if (bgmBus) {
    teardownBus(bgmBus, 0.07);
    bgmBus = null;
  }
}

function stopMusicPreviewInternal(restoreBgm: boolean): void {
  previewGeneration++;
  previewActive = false;
  if (previewBus) {
    teardownBus(previewBus, 0.065);
    previewBus = null;
  }
  if (restoreBgm && desiredBgmEnabled && desiredBgmTrack !== 'none' && isPageActive()) {
    tryResumeAndStartBgm();
  }
}

function startPreviewPlayback(
  ctx: AudioContext,
  bus: MusicBus,
  trackId: Exclude<MusicTrackId, 'none'>
): void {
  if (bus.stopped || previewBus !== bus || !hasWindow()) return;
  const spec = MUSIC_SPECS[trackId];
  let step = 0;
  playMusicStep(ctx, bus, step);
  step = (step + 1) % spec.totalSteps;

  bus.intervalId = window.setInterval(() => {
    if (bus.stopped || previewBus !== bus || !isPageActive()) return;
    if (!sharedCtx || sharedCtx.state !== 'running') return;
    playMusicStep(sharedCtx, bus, step);
    step = (step + 1) % spec.totalSteps;
  }, spec.stepMs);

  // Schedule a gentle fade-out just before the ~4.5s auto-stop
  bus.stopTimeoutId = window.setTimeout(() => {
    if (bus.stopped || previewBus !== bus) return;
    stopMusicPreviewInternal(true);
  }, 4450);
}

/**
 * Plays a crisp ~4.5s audition snippet of `trackId`, temporarily ducking active BGM.
 * Automatically stops and restores BGM if enabled; passing `'none'` stops any active preview.
 */
export function previewMusicTrack(trackId: MusicTrackId): void {
  if (!hasWindow()) return;
  ensureLifecycleListeners();

  stopMusicPreviewInternal(false);

  if (trackId === 'none') {
    if (desiredBgmEnabled && desiredBgmTrack !== 'none' && isPageActive()) {
      tryResumeAndStartBgm();
    }
    return;
  }

  // Temporarily pause active BGM so the preview plays cleanly without clashing
  pauseBgmForLifecycle();

  const ctx = getCtx();
  if (!ctx) return;

  previewActive = true;
  const gen = ++previewGeneration;
  const bus = createMusicBus(ctx, trackId, gen, true);
  previewBus = bus;

  // Failsafe auto-clear if browser refuses resume
  bus.stopTimeoutId = window.setTimeout(() => {
    if (previewGeneration === gen && previewActive) {
      stopMusicPreviewInternal(true);
    }
  }, 4500);

  if (ctx.state === 'running') {
    if (bus.stopTimeoutId !== null) {
      clearTimeout(bus.stopTimeoutId);
      bus.stopTimeoutId = null;
    }
    startPreviewPlayback(ctx, bus, trackId);
  } else {
    ctx
      .resume()
      .then(() => {
        if (previewGeneration !== gen || !previewActive || bus.stopped) return;
        if (bus.stopTimeoutId !== null) {
          clearTimeout(bus.stopTimeoutId);
          bus.stopTimeoutId = null;
        }
        startPreviewPlayback(ctx, bus, trackId);
      })
      .catch(() => {});
  }
}

/** Immediately stops any active music preview and restores BGM if enabled. */
export function stopMusicPreview(): void {
  stopMusicPreviewInternal(true);
}

// ============================================================================
// Tactile SFX Engine (5 unlockable packs + backward-compatible exports)
// ============================================================================

function playStorybookChimeNote(
  ctx: AudioContext,
  freq: number,
  durationSec: number,
  peakGain: number,
  now: number
): void {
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
    safeDisconnect(osc1);
    safeDisconnect(gain1);
  };
  osc2.onended = () => {
    safeDisconnect(osc2);
    safeDisconnect(gain2);
  };
}

function playSoftMarimbaNote(
  ctx: AudioContext,
  freq: number,
  durationSec: number,
  peakGain: number,
  now: number
): void {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1600, now);
  filter.Q.setValueAtTime(0.8, now);
  filter.connect(ctx.destination);

  const bodyDur = Math.max(0.09, durationSec * 0.88);
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq * 1.015, now);
  osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.018);
  gain1.gain.setValueAtTime(0.0001, now);
  gain1.gain.exponentialRampToValueAtTime(peakGain * 1.06, now + 0.01);
  gain1.gain.exponentialRampToValueAtTime(0.0001, now + bodyDur);
  osc1.connect(gain1);
  gain1.connect(filter);

  // Damped wooden mallet bar overtone
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 3.98, now);
  gain2.gain.setValueAtTime(0.0001, now);
  gain2.gain.exponentialRampToValueAtTime(peakGain * 0.18, now + 0.005);
  gain2.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.04, bodyDur * 0.25));
  osc2.connect(gain2);
  gain2.connect(filter);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + bodyDur + 0.025);
  osc2.stop(now + bodyDur * 0.35 + 0.02);
  osc2.onended = () => {
    safeDisconnect(osc2);
    safeDisconnect(gain2);
  };
  osc1.onended = () => {
    safeDisconnect(osc1);
    safeDisconnect(gain1);
    safeDisconnect(filter);
  };
}

function playCrystalHarpNote(
  ctx: AudioContext,
  freq: number,
  durationSec: number,
  peakGain: number,
  now: number
): void {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(4800, now);
  filter.Q.setValueAtTime(0.5, now);
  filter.connect(ctx.destination);

  const ringDur = durationSec * 1.25;
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, now);
  gain1.gain.setValueAtTime(0.0001, now);
  gain1.gain.exponentialRampToValueAtTime(peakGain * 0.92, now + 0.005);
  gain1.gain.exponentialRampToValueAtTime(0.0001, now + ringDur);
  osc1.connect(gain1);
  gain1.connect(filter);

  // Shimmering 2x harmonic
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, now);
  gain2.gain.setValueAtTime(0.0001, now);
  gain2.gain.exponentialRampToValueAtTime(peakGain * 0.34, now + 0.004);
  gain2.gain.exponentialRampToValueAtTime(0.0001, now + ringDur * 0.62);
  osc2.connect(gain2);
  gain2.connect(filter);

  // Crystalline 3x harmonic
  const osc3 = ctx.createOscillator();
  const gain3 = ctx.createGain();
  osc3.type = 'triangle';
  osc3.frequency.setValueAtTime(freq * 3, now);
  gain3.gain.setValueAtTime(0.0001, now);
  gain3.gain.exponentialRampToValueAtTime(peakGain * 0.14, now + 0.003);
  gain3.gain.exponentialRampToValueAtTime(0.0001, now + ringDur * 0.4);
  osc3.connect(gain3);
  gain3.connect(filter);

  osc1.start(now);
  osc2.start(now);
  osc3.start(now);
  osc1.stop(now + ringDur + 0.025);
  osc2.stop(now + ringDur * 0.7 + 0.02);
  osc3.stop(now + ringDur * 0.45 + 0.02);
  osc2.onended = () => {
    safeDisconnect(osc2);
    safeDisconnect(gain2);
  };
  osc3.onended = () => {
    safeDisconnect(osc3);
    safeDisconnect(gain3);
  };
  osc1.onended = () => {
    safeDisconnect(osc1);
    safeDisconnect(gain1);
    safeDisconnect(filter);
  };
}

function playRetroArcadeNote(
  ctx: AudioContext,
  freq: number,
  durationSec: number,
  peakGain: number,
  now: number
): void {
  // Soft filtered triangle + muted square chip voice (never harsh)
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1950, now);
  filter.Q.setValueAtTime(1.1, now);
  filter.connect(ctx.destination);

  const blipDur = Math.max(0.065, durationSec * 0.72);
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq * 0.96, now);
  osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.016);
  gain1.gain.setValueAtTime(0.0001, now);
  gain1.gain.exponentialRampToValueAtTime(peakGain * 0.85, now + 0.005);
  gain1.gain.exponentialRampToValueAtTime(0.0001, now + blipDur);
  osc1.connect(gain1);
  gain1.connect(filter);

  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'square';
  osc2.frequency.setValueAtTime(freq, now);
  gain2.gain.setValueAtTime(0.0001, now);
  gain2.gain.exponentialRampToValueAtTime(peakGain * 0.16, now + 0.004);
  gain2.gain.exponentialRampToValueAtTime(0.0001, now + blipDur * 0.6);
  osc2.connect(gain2);
  gain2.connect(filter);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + blipDur + 0.02);
  osc2.stop(now + blipDur * 0.7 + 0.02);
  osc2.onended = () => {
    safeDisconnect(osc2);
    safeDisconnect(gain2);
  };
  osc1.onended = () => {
    safeDisconnect(osc1);
    safeDisconnect(gain1);
    safeDisconnect(filter);
  };
}

function playCozyWoodblockNote(
  ctx: AudioContext,
  freq: number,
  durationSec: number,
  peakGain: number,
  now: number
): void {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1850, now);
  filter.Q.setValueAtTime(1.4, now);
  filter.connect(ctx.destination);

  // Tactile bamboo/wood body with snappy pitch-drop attack
  const knockDur = Math.max(0.075, Math.min(durationSec * 0.68, 0.24));
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq * 1.28, now);
  osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.022);
  gain1.gain.setValueAtTime(0.0001, now);
  gain1.gain.exponentialRampToValueAtTime(peakGain * 1.05, now + 0.003);
  gain1.gain.exponentialRampToValueAtTime(0.0001, now + knockDur);
  osc1.connect(gain1);
  gain1.connect(filter);

  // Crisp hollow knock transient
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 1.9, now);
  osc2.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.015);
  gain2.gain.setValueAtTime(0.0001, now);
  gain2.gain.exponentialRampToValueAtTime(peakGain * 0.28, now + 0.002);
  gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
  osc2.connect(gain2);
  gain2.connect(filter);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + knockDur + 0.025);
  osc2.stop(now + 0.075);
  osc2.onended = () => {
    safeDisconnect(osc2);
    safeDisconnect(gain2);
  };
  osc1.onended = () => {
    safeDisconnect(osc1);
    safeDisconnect(gain1);
    safeDisconnect(filter);
  };
}

/**
 * Synthesizes a tactile note in the selected SFX pack voice
 * with clean exponential decay and automatic node disconnect.
 */
function playPackNote(
  freq: number,
  durationSec: number,
  peakGain = 0.08,
  delaySec = 0,
  pack: SfxPackId = 'storybook-chime'
): void {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  switch (pack) {
    case 'soft-marimba':
      playSoftMarimbaNote(ctx, freq, durationSec, peakGain, now);
      break;
    case 'crystal-harp':
      playCrystalHarpNote(ctx, freq, durationSec, peakGain, now);
      break;
    case 'retro-arcade':
      playRetroArcadeNote(ctx, freq, durationSec, peakGain, now);
      break;
    case 'cozy-woodblock':
      playCozyWoodblockNote(ctx, freq, durationSec, peakGain, now);
      break;
    case 'storybook-chime':
    default:
      playStorybookChimeNote(ctx, freq, durationSec, peakGain, now);
      break;
  }
}

const PENTATONIC_HZ = [
  523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
];

/** Escalating harmonic chime while dragging across letters */
export function playTraceStep(
  stepIndex: number,
  enabled: boolean,
  pack: SfxPackId = 'storybook-chime'
): void {
  if (!enabled) return;
  const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, stepIndex));
  playPackNote(PENTATONIC_HZ[idx], 0.16, 0.058, 0, pack);
}

/** Richer ascending chord when a valid word locks in (lifts pitch on combo streaks!) */
export function playWordFound(
  enabled: boolean,
  combo = 1,
  pack: SfxPackId = 'storybook-chime'
): void {
  if (!enabled) return;
  const pitchLift = Math.pow(1.06, Math.min(3, Math.max(0, combo - 1)));
  playPackNote(523.25 * pitchLift, 0.24, 0.075, 0, pack);
  playPackNote(659.25 * pitchLift, 0.26, 0.075, 0.055, pack);
  playPackNote(783.99 * pitchLift, 0.32, 0.085, 0.11, pack);
  if (combo >= 2) {
    playPackNote(1046.5 * pitchLift, 0.36, 0.08, 0.165, pack);
  }
}

/** Soft dull wood tap on invalid swipe release */
export function playWrongSwipe(enabled: boolean, pack: SfxPackId = 'storybook-chime'): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (pack === 'cozy-woodblock') {
    const knock = (offset: number, startHz: number, endHz: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(startHz, now + offset);
      osc.frequency.exponentialRampToValueAtTime(endHz, now + offset + 0.055);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.052, now + offset + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.075);
      osc.onended = () => {
        safeDisconnect(osc);
        safeDisconnect(gain);
      };
    };
    knock(0, 185, 130);
    knock(0.055, 150, 110);
    return;
  }

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  let startHz = 195;
  let endHz = 135;
  let peak = 0.055;
  let filterHz: number | null = null;

  if (pack === 'soft-marimba') {
    osc.type = 'sine';
    startHz = 165;
    endHz = 112;
    filterHz = 900;
  } else if (pack === 'crystal-harp') {
    osc.type = 'sine';
    startHz = 280;
    endHz = 210;
    peak = 0.044;
  } else if (pack === 'retro-arcade') {
    osc.type = 'square';
    startHz = 185;
    endHz = 110;
    peak = 0.032;
    filterHz = 1200;
  } else {
    osc.type = 'triangle';
  }

  osc.frequency.setValueAtTime(startHz, now);
  osc.frequency.exponentialRampToValueAtTime(endHz, now + 0.09);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

  if (filterHz) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, now);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      safeDisconnect(osc);
      safeDisconnect(filter);
      safeDisconnect(gain);
    };
  } else {
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      safeDisconnect(osc);
      safeDisconnect(gain);
    };
  }

  osc.start(now);
  osc.stop(now + 0.11);
}

export function playBonusWord(enabled: boolean, pack: SfxPackId = 'storybook-chime'): void {
  if (!enabled) return;
  playPackNote(880, 0.2, 0.068, 0, pack);
  playPackNote(1174.66, 0.28, 0.078, 0.07, pack);
}

/** Sparkling golden arpeggio for discovering the stage's Secret Golden Word */
export function playSecretGoldenWord(enabled: boolean, pack: SfxPackId = 'storybook-chime'): void {
  if (!enabled) return;
  const notes = [659.25, 783.99, 987.77, 1318.51, 1567.98];
  notes.forEach((hz, i) => {
    playPackNote(hz, 0.35, 0.078, i * 0.06, pack);
  });
}

export function playWhisperChime(enabled: boolean, pack: SfxPackId = 'storybook-chime'): void {
  if (!enabled) return;
  playPackNote(698.46, 0.26, 0.06, 0, pack);
  playPackNote(1046.5, 0.32, 0.058, 0.08, pack);
}

export function playStageClearFanfare(enabled: boolean, pack: SfxPackId = 'storybook-chime'): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  notes.forEach((hz, i) => {
    playPackNote(hz, 0.38, 0.082, i * 0.08, pack);
  });
}

export function playUiTap(enabled: boolean, pack: SfxPackId = 'storybook-chime'): void {
  if (!enabled) return;
  playPackNote(440, 0.08, 0.04, 0, pack);
}

/** Crystalline ascending bell note for staggered 1–3 star reveal */
export function playStarPop(
  starIndex: 1 | 2 | 3,
  enabled: boolean,
  pack: SfxPackId = 'storybook-chime'
): void {
  if (!enabled) return;
  const baseHz = starIndex === 1 ? 783.99 : starIndex === 2 ? 987.77 : 1318.51;
  playPackNote(baseHz, 0.28, 0.075, 0, pack);
  playPackNote(baseHz * 1.5, 0.24, 0.04, 0.035, pack);
}

/** Rich harmonic triumph chord for 3-star perfection */
export function playThreeStarTriumph(enabled: boolean, pack: SfxPackId = 'storybook-chime'): void {
  if (!enabled) return;
  const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
  chord.forEach((hz, i) => {
    playPackNote(hz, 0.44, 0.072, i * 0.055, pack);
  });
}

/** Bright shimmering overtone when hitting x3 or x4 combo streaks */
export function playComboMilestone(
  combo: number,
  enabled: boolean,
  pack: SfxPackId = 'storybook-chime'
): void {
  if (!enabled || combo < 3) return;
  const lift = combo >= 4 ? 1.12 : 1;
  playPackNote(880 * lift, 0.22, 0.055, 0, pack);
  playPackNote(1318.51 * lift, 0.28, 0.06, 0.05, pack);
}

/** Warm golden treasure arpeggio when opening a Star Milestone Chest */
export function playMilestoneChestOpen(enabled: boolean, pack: SfxPackId = 'storybook-chime'): void {
  if (!enabled) return;
  const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
  notes.forEach((hz, i) => {
    playPackNote(hz, 0.36, 0.076, i * 0.065, pack);
  });
}

/** Crisp harmonic coin-clink chime when flying coin sparks land in the HUD badge */
export function playCoinClink(
  enabled: boolean,
  pitchStep = 0,
  pack: SfxPackId = 'storybook-chime'
): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const lift = Math.pow(1.06, Math.min(6, Math.max(0, pitchStep)));
  const now = ctx.currentTime;
  const fundamentalHz = 1318.51 * lift;

  if (pack === 'soft-marimba') {
    playSoftMarimbaNote(ctx, fundamentalHz * 0.85, 0.16, 0.05, now);
    playSoftMarimbaNote(ctx, fundamentalHz * 1.12, 0.14, 0.032, now + 0.025);
    return;
  }
  if (pack === 'cozy-woodblock') {
    playCozyWoodblockNote(ctx, fundamentalHz * 0.78, 0.13, 0.052, now);
    playCozyWoodblockNote(ctx, fundamentalHz * 1.04, 0.11, 0.036, now + 0.024);
    return;
  }
  if (pack === 'retro-arcade') {
    playRetroArcadeNote(ctx, fundamentalHz * 0.9, 0.12, 0.05, now);
    playRetroArcadeNote(ctx, fundamentalHz * 1.2, 0.14, 0.048, now + 0.032);
    return;
  }

  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(fundamentalHz, now);
  osc1.frequency.exponentialRampToValueAtTime(fundamentalHz * 1.12, now + 0.028);
  gain1.gain.setValueAtTime(0.0001, now);
  gain1.gain.exponentialRampToValueAtTime(pack === 'crystal-harp' ? 0.046 : 0.048, now + 0.005);
  gain1.gain.exponentialRampToValueAtTime(0.0001, now + (pack === 'crystal-harp' ? 0.24 : 0.19));
  osc1.connect(gain1);
  gain1.connect(ctx.destination);

  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = pack === 'crystal-harp' ? 'sine' : 'triangle';
  osc2.frequency.setValueAtTime(fundamentalHz * 2, now);
  gain2.gain.setValueAtTime(0.0001, now);
  gain2.gain.exponentialRampToValueAtTime(pack === 'crystal-harp' ? 0.03 : 0.024, now + 0.004);
  gain2.gain.exponentialRampToValueAtTime(0.0001, now + (pack === 'crystal-harp' ? 0.16 : 0.11));
  osc2.connect(gain2);
  gain2.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + (pack === 'crystal-harp' ? 0.26 : 0.21));
  osc2.stop(now + (pack === 'crystal-harp' ? 0.18 : 0.13));
  osc1.onended = () => {
    safeDisconnect(osc1);
    safeDisconnect(gain1);
  };
  osc2.onended = () => {
    safeDisconnect(osc2);
    safeDisconnect(gain2);
  };

  if (pack === 'crystal-harp') {
    const osc3 = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(fundamentalHz * 3, now);
    gain3.gain.setValueAtTime(0.0001, now);
    gain3.gain.exponentialRampToValueAtTime(0.015, now + 0.003);
    gain3.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc3.connect(gain3);
    gain3.connect(ctx.destination);
    osc3.start(now);
    osc3.stop(now + 0.16);
    osc3.onended = () => {
      safeDisconnect(osc3);
      safeDisconnect(gain3);
    };
  }
}

/**
 * Auditions an SFX pack on demand (always audible on click):
 * plays a crisp 3-note ascending chime plus a warm lock-in flourish.
 */
export function previewSfxPack(packId: SfxPackId): void {
  playPackNote(523.25, 0.18, 0.068, 0, packId);
  playPackNote(659.25, 0.2, 0.072, 0.075, packId);
  playPackNote(783.99, 0.24, 0.076, 0.15, packId);
  // Crisp lock-in flourish
  playPackNote(1046.5, 0.34, 0.082, 0.23, packId);
  playPackNote(1318.51, 0.32, 0.056, 0.275, packId);
}

/**
 * Kid-friendly soft spoken word reader via Web Speech API (cleanly guarded).
 */
export function speakWordSafely(word: string, enabled: boolean): void {
  if (!enabled) return;
  if (!hasWindow() || !('speechSynthesis' in window)) return;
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
  if (!hasWindow() || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
