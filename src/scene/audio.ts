import type { AudioCueId, ChatterAudioProfile, SubjectId } from '../contracts';

const MUTE_STORAGE_KEY = 'iar_audio_muted';

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let ambienceStarted = false;
let roomAmbienceSources: AudioScheduledSourceNode[] = [];
let roomAmbienceBus: GainNode | null = null;
let buzzTimer: number | null = null;
let mechTimer: number | null = null;
let suspendTimer: number | null = null;
let muted = readStoredMute();
const muteListeners = new Set<(muted: boolean) => void>();

function readStoredMute(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isAudioMuted(): boolean {
  return muted;
}

export function subscribeAudioMute(listener: (isMuted: boolean) => void): () => void {
  muteListeners.add(listener);
  return () => muteListeners.delete(listener);
}

export function setAudioMuted(nextMuted: boolean): void {
  muted = nextMuted;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MUTE_STORAGE_KEY, nextMuted ? '1' : '0');
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
  if (suspendTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(suspendTimer);
    suspendTimer = null;
  }
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(nextMuted ? 0 : 1.0, ctx.currentTime, 0.04);
    if (nextMuted && typeof window !== 'undefined') {
      const targetCtx = ctx;
      suspendTimer = window.setTimeout(() => {
        suspendTimer = null;
        if (muted && targetCtx.state === 'running') {
          void targetCtx.suspend().catch(() => {});
        }
      }, 180);
    }
  }
  if (!nextMuted) {
    unlockAudio();
  }
  muteListeners.forEach((fn) => fn(nextMuted));
}

export function toggleAudioMuted(): void {
  setAudioMuted(!muted);
}

function getContext(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    if (!ctx) {
      ctx = new AudioCtx();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.15;
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 1.0;
      masterGain.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (!masterGain) return null;
    return { ctx, out: masterGain };
  } catch {
    return null;
  }
}

export { getContext as getAudioPlaybackContext };

function getNoiseBuffer(audioCtx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === audioCtx.sampleRate) {
    return noiseBuffer;
  }
  const length = audioCtx.sampleRate * 3;
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.06 * white) / 1.06;
    data[i] = white * 0.65 + last * 1.4;
  }
  noiseBuffer = buffer;
  return buffer;
}

function startAmbience(): void {
  if (ambienceStarted || muted) return;
  const audio = getContext();
  if (!audio) return;
  ambienceStarted = true;

  const { ctx: c, out } = audio;
  const room = c.createGain();
  room.connect(out);
  roomAmbienceBus = room;
  const now = c.currentTime;

  // 1. Subtle 60Hz + 120Hz electrical hum (120Hz overtone projects on laptop speakers)
  const humFilter = c.createBiquadFilter();
  humFilter.type = 'lowpass';
  humFilter.frequency.value = 280;
  const humGain = c.createGain();
  humGain.gain.setValueAtTime(0.0001, now);
  humGain.gain.linearRampToValueAtTime(0.028, now + 1.2);
  humFilter.connect(humGain).connect(room);

  const osc60 = c.createOscillator();
  osc60.type = 'sine';
  osc60.frequency.value = 60;
  osc60.connect(humFilter);
  osc60.start();

  const osc120 = c.createOscillator();
  osc120.type = 'sine';
  osc120.frequency.value = 120;
  const g120 = c.createGain();
  g120.gain.value = 0.55;
  osc120.connect(g120).connect(humFilter);
  osc120.start();

  // 2. Quiet ventilation air loop
  const ventSrc = c.createBufferSource();
  ventSrc.buffer = getNoiseBuffer(c);
  ventSrc.loop = true;
  const ventFilter = c.createBiquadFilter();
  ventFilter.type = 'lowpass';
  ventFilter.frequency.value = 380;
  const ventGain = c.createGain();
  ventGain.gain.setValueAtTime(0.0001, now);
  ventGain.gain.linearRampToValueAtTime(0.028, now + 1.5);
  ventSrc.connect(ventFilter).connect(ventGain).connect(room);
  ventSrc.start();
  roomAmbienceSources = [osc60, osc120, ventSrc];

  // 3. Occasional faint fluorescent tube buzz
  const scheduleBuzz = () => {
    if (typeof window === 'undefined') return;
    const delayMs = 8500 + Math.random() * 10000;
    buzzTimer = window.setTimeout(() => {
      if (!muted && ctx && masterGain && ctx.state === 'running') {
        const t = ctx.currentTime;
        const dur = 0.55 + Math.random() * 0.85;
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 120;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 520;
        bp.Q.value = 2.6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.024, t + 0.12);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        osc.connect(bp).connect(g).connect(room);
        osc.start(t);
        osc.stop(t + dur + 0.05);
      }
      scheduleBuzz();
    }, delayMs);
  };
  scheduleBuzz();

  // 4. Periodical distant mechanical room noises (relay click, pipe tick, brief motor whirr)
  const scheduleMechanical = (initial = false) => {
    if (typeof window === 'undefined') return;
    const delayMs = initial ? 2200 + Math.random() * 2300 : 3500 + Math.random() * 4500;
    mechTimer = window.setTimeout(() => {
      if (!muted && ctx && masterGain && ctx.state === 'running') {
        const t = ctx.currentTime;
        const variant = Math.floor(Math.random() * 3);
        if (variant === 0) {
          // Distant duct/pipe metallic tick
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(310 + Math.random() * 70, t);
          osc.frequency.exponentialRampToValueAtTime(175, t + 0.12);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.075, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
          osc.connect(g).connect(room);
          osc.start(t);
          osc.stop(t + 0.16);
          playNoiseBurst(920, 2.4, 0.045, 0.068, 0, 'bandpass', room);
        } else if (variant === 1) {
          // Wall relay / vent louver click-clunk
          playNoiseBurst(1180, 2.2, 0.028, 0.085, 0, 'bandpass', room);
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(115, t + 0.085);
          osc.frequency.exponentialRampToValueAtTime(58, t + 0.17);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t + 0.08);
          g.gain.linearRampToValueAtTime(0.075, t + 0.09);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
          osc.connect(g).connect(room);
          osc.start(t + 0.08);
          osc.stop(t + 0.19);
        } else {
          // Faint brief equipment/fan motor whirr
          const dur = 0.55 + Math.random() * 0.4;
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(175, t);
          osc.frequency.linearRampToValueAtTime(225, t + dur * 0.45);
          osc.frequency.linearRampToValueAtTime(160, t + dur);
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 390;
          bp.Q.value = 2.0;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.052, t + 0.14);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(bp).connect(g).connect(room);
          osc.start(t);
          osc.stop(t + dur + 0.04);
        }
      }
      scheduleMechanical();
    }, delayMs);
  };
  scheduleMechanical(true);
}

export function stopAmbienceTimers(): void {
  if (buzzTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(buzzTimer);
    buzzTimer = null;
  }
  if (mechTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(mechTimer);
    mechTimer = null;
  }
}

export function stopRoomAmbience(): void {
  stopAmbienceTimers();
  roomAmbienceBus?.disconnect();
  roomAmbienceBus = null;
  for (const source of roomAmbienceSources) source.stop();
  roomAmbienceSources = [];
  ambienceStarted = false;
}

export function unlockAudio(): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  if (!ambienceStarted) {
    startAmbience();
  }
}

function playNoiseBurst(
  freq: number,
  q: number,
  durationSec: number,
  peakGain: number,
  startOffsetSec = 0,
  filterType: BiquadFilterType = 'bandpass',
  destination?: AudioNode,
): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx: c, out } = audio;
  const t = c.currentTime + startOffsetSec;
  const src = c.createBufferSource();
  src.buffer = getNoiseBuffer(c);
  const filter = c.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, t);
  filter.Q.setValueAtTime(q, t);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peakGain, t + Math.min(0.014, durationSec * 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, t + durationSec);
  src.connect(filter).connect(g).connect(destination ?? out);
  src.start(t, Math.random() * 1.5, durationSec + 0.03);
}

export function playStampImpactSound(): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx: c, out } = audio;
  const t = c.currentTime;

  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(165, t);
  osc.frequency.exponentialRampToValueAtTime(52, t + 0.15);
  const g = c.createGain();
  g.gain.setValueAtTime(0.72, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + 0.22);

  playNoiseBurst(950, 0.9, 0.075, 0.38, 0, 'lowpass');
}

export function playStampPickupSound(): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx: c, out } = audio;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(260, t);
  osc.frequency.exponentialRampToValueAtTime(155, t + 0.05);
  const g = c.createGain();
  g.gain.setValueAtTime(0.22, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + 0.075);
}

export function playPinClickSound(): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx: c, out } = audio;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1520, t);
  osc.frequency.exponentialRampToValueAtTime(920, t + 0.03);
  const g = c.createGain();
  g.gain.setValueAtTime(0.2, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + 0.042);
  playNoiseBurst(2100, 1.5, 0.03, 0.2);
}

/** Lifting the document folder/stack off the desk (heavier desk-release tap + double-layer rustle). */
export function playPaperSound(): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx: c, out } = audio;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(145, t);
  osc.frequency.exponentialRampToValueAtTime(76, t + 0.055);
  const g = c.createGain();
  g.gain.setValueAtTime(0.18, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + 0.07);
  playNoiseBurst(860, 0.85, 0.12, 0.24);
  playNoiseBurst(1380, 1.1, 0.14, 0.18, 0.035);
}

/** Lifting the spiral notebook or handbook (soft cover thump + muted page rustle). */
export function playNotebookSound(): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx: c, out } = audio;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(185, t);
  osc.frequency.exponentialRampToValueAtTime(105, t + 0.06);
  const g = c.createGain();
  g.gain.setValueAtTime(0.22, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + 0.08);
  playNoiseBurst(1200, 1.0, 0.095, 0.2);
}

/** Sliding/flipping a single paper sheet (crisp high paper whisper, no desk thump). */
export function playPageTurnSound(): void {
  playNoiseBurst(2350, 1.4, 0.11, 0.21);
  playNoiseBurst(3100, 1.6, 0.075, 0.14, 0.045);
}

/** Heavy interrogation-room door latch + slow creak (~0.70s) matching the visual door opening. */
export function playDoorOpenSound(): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx: c, out } = audio;
  const t = c.currentTime;
  playNoiseBurst(1350, 2.0, 0.045, 0.26);
  const osc = c.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(165, t + 0.07);
  osc.frequency.linearRampToValueAtTime(222, t + 0.42);
  osc.frequency.linearRampToValueAtTime(192, t + 0.68);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 520;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t + 0.07);
  g.gain.linearRampToValueAtTime(0.14, t + 0.19);
  g.gain.linearRampToValueAtTime(0.1, t + 0.5);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
  osc.connect(lp).connect(g).connect(out);
  osc.start(t + 0.07);
  osc.stop(t + 0.72);
  playNoiseBurst(420, 0.9, 0.08, 0.12, 0.58, 'lowpass');
}

/** Swing whoosh + heavy door frame thud + latch shut (~0.55s). */
export function playDoorCloseSound(): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx: c, out } = audio;
  const t = c.currentTime;
  playNoiseBurst(340, 0.7, 0.14, 0.14, 0, 'lowpass');
  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(118, t + 0.14);
  osc.frequency.exponentialRampToValueAtTime(44, t + 0.3);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t + 0.13);
  g.gain.linearRampToValueAtTime(0.42, t + 0.145);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
  osc.connect(g).connect(out);
  osc.start(t + 0.13);
  osc.stop(t + 0.36);
  playNoiseBurst(520, 0.9, 0.07, 0.26, 0.14, 'lowpass');
  playNoiseBurst(1420, 2.2, 0.04, 0.22, 0.32);
  const tail = c.createOscillator();
  tail.type = 'sine';
  tail.frequency.setValueAtTime(72, t + 0.32);
  tail.frequency.exponentialRampToValueAtTime(40, t + 0.54);
  const tg = c.createGain();
  tg.gain.setValueAtTime(0.08, t + 0.32);
  tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  tail.connect(tg).connect(out);
  tail.start(t + 0.32);
  tail.stop(t + 0.56);
}

/** Six deliberate alternating footsteps spanning ~1.7s to match the 2.1s walk across the room. */
export function playFootstepsSound(): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx: c, out } = audio;
  const steps = [
    { offset: 0.24, level: 0.16, freq: 130 },
    { offset: 0.52, level: 0.2, freq: 142 },
    { offset: 0.8, level: 0.24, freq: 132 },
    { offset: 1.08, level: 0.25, freq: 144 },
    { offset: 1.36, level: 0.22, freq: 130 },
    { offset: 1.64, level: 0.18, freq: 140 },
  ];
  for (const step of steps) {
    const t = c.currentTime + step.offset;
    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(step.freq, t);
    osc.frequency.exponentialRampToValueAtTime(step.freq * 0.43, t + 0.075);
    const g = c.createGain();
    g.gain.setValueAtTime(step.level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.11);
    playNoiseBurst(480, 0.8, 0.055, step.level * 0.82, step.offset, 'lowpass');
  }
}

export function playChairScrapeSound(): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx: c, out } = audio;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, t);
  osc.frequency.linearRampToValueAtTime(170, t + 0.38);
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(460, t);
  bp.Q.value = 3.0;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.28, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  osc.connect(bp).connect(g).connect(out);
  osc.start(t);
  osc.stop(t + 0.45);
  playNoiseBurst(620, 2.0, 0.36, 0.22);
}

interface VoiceStyle {
  wave: OscillatorType;
  bend: number;
  alternatingBend?: boolean;
  filterMult: number;
  q: number;
  attackSec: number;
  durationSec: number;
  gain: number;
  grit?: number;
}

const DEFAULT_VOICE: VoiceStyle = {
  wave: 'triangle',
  bend: 0.88,
  filterMult: 1.45,
  q: 1.15,
  attackSec: 0.006,
  durationSec: 0.046,
  gain: 0.36,
};

const VOICE_STYLES: Record<SubjectId, VoiceStyle> = {
  // Guarded, weary nurse — warm triangle with a soft downward sigh
  mara: {
    wave: 'triangle',
    bend: 0.84,
    filterMult: 1.35,
    q: 1.0,
    attackSec: 0.009,
    durationSec: 0.052,
    gain: 0.35,
  },
  // Dry, understated loner — flat, matter-of-fact sine
  elias: {
    wave: 'sine',
    bend: 0.96,
    filterMult: 1.2,
    q: 1.4,
    attackSec: 0.005,
    durationSec: 0.036,
    gain: 0.36,
  },
  // Weathered, raspy maintenance worker — gritty filtered sawtooth + warble
  walter: {
    wave: 'sawtooth',
    bend: 0.82,
    alternatingBend: true,
    filterMult: 1.75,
    q: 1.3,
    attackSec: 0.007,
    durationSec: 0.056,
    gain: 0.32,
    grit: 0.06,
  },
  // Composed, analytical, polite — crisp, precise upward-tilted triangle
  daniel: {
    wave: 'triangle',
    bend: 1.04,
    filterMult: 1.65,
    q: 1.7,
    attackSec: 0.003,
    durationSec: 0.035,
    gain: 0.35,
  },
  // Gruff, heavy, guarded — dark chesty sawtooth drop
  victor: {
    wave: 'sawtooth',
    bend: 0.8,
    filterMult: 1.35,
    q: 0.95,
    attackSec: 0.006,
    durationSec: 0.052,
    gain: 0.33,
  },
  // Bright, articulate, poised — clear expressive sine with light upward lilt
  clara: {
    wave: 'sine',
    bend: 1.07,
    filterMult: 1.75,
    q: 1.25,
    attackSec: 0.006,
    durationSec: 0.044,
    gain: 0.37,
  },
  // Calm, thoughtful, steady — mellow rounded sine
  rajiv: {
    wave: 'sine',
    bend: 0.92,
    filterMult: 1.3,
    q: 1.0,
    attackSec: 0.008,
    durationSec: 0.048,
    gain: 0.36,
  },
  // Sharp, tense, quick-witted — bright staccato square/triangle
  nora: {
    wave: 'square',
    bend: 1.09,
    filterMult: 2.0,
    q: 1.85,
    attackSec: 0.003,
    durationSec: 0.03,
    gain: 0.27,
  },
  // Cold, eerie, unnaturally poised — flat, hollow resonant sine
  adrian: {
    wave: 'sine',
    bend: 1.0,
    filterMult: 1.5,
    q: 2.4,
    attackSec: 0.005,
    durationSec: 0.045,
    gain: 0.38,
  },
  // Anxious, fast-talking, jittery — jumpy alternating micro-bends
  simon: {
    wave: 'triangle',
    bend: 1.12,
    alternatingBend: true,
    filterMult: 1.85,
    q: 1.5,
    attackSec: 0.003,
    durationSec: 0.031,
    gain: 0.35,
    grit: 0.035,
  },
  // Deep, ominous, deliberate — dark heavy sawtooth
  hayes: {
    wave: 'sawtooth',
    bend: 0.86,
    filterMult: 1.22,
    q: 1.1,
    attackSec: 0.01,
    durationSec: 0.062,
    gain: 0.34,
  },
};

export function playChatterBlip(
  profile: ChatterAudioProfile,
  subjectId?: SubjectId | null,
): void {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx: c, out } = audio;
  const t = c.currentTime;
  const style = (subjectId && VOICE_STYLES[subjectId]) || DEFAULT_VOICE;
  const pitch = Math.max(
    90,
    profile.basePitchHz + (Math.random() - 0.5) * profile.pitchVarianceHz,
  );
  const endPitch = style.alternatingBend
    ? pitch * (Math.random() > 0.5 ? style.bend : 1 / style.bend)
    : pitch * style.bend;

  const osc = c.createOscillator();
  osc.type = style.wave;
  osc.frequency.setValueAtTime(pitch, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(70, endPitch), t + style.durationSec * 0.85);

  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(pitch * style.filterMult, t);
  bp.Q.value = style.q;

  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(style.gain, t + style.attackSec);
  g.gain.exponentialRampToValueAtTime(0.0001, t + style.durationSec);

  osc.connect(bp).connect(g).connect(out);
  osc.start(t);
  osc.stop(t + style.durationSec + 0.01);

  if (style.grit) {
    playNoiseBurst(pitch * 2.6, 1.5, style.durationSec * 0.75, style.grit);
  }
}

export function playAudioCue(cueId: AudioCueId): void {
  switch (cueId) {
    case 'sfx.pin_click':
      playPinClickSound();
      break;
    case 'sfx.door_open':
      playDoorOpenSound();
      break;
    case 'sfx.door_close':
      playDoorCloseSound();
      break;
    case 'sfx.footsteps':
      playFootstepsSound();
      break;
    case 'sfx.chair_scrape':
      playChairScrapeSound();
      break;
    case 'sfx.stamp_impact':
      playStampImpactSound();
      break;
    case 'sfx.stamp_pickup':
      playStampPickupSound();
      break;
    case 'sfx.paper_pickup':
    case 'sfx.paper_rustle':
      playPaperSound();
      break;
    case 'sfx.notebook_open':
      playNotebookSound();
      break;
    case 'sfx.page_turn':
      playPageTurnSound();
      break;
    case 'music.ending_credits':
      break;
    default:
      break;
  }
}
