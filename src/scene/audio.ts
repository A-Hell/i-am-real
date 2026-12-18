import type { AudioCueId, ChatterAudioProfile, SubjectId } from '../contracts';
import { playRecording, preloadRecordedAudio, recordingReady, type RecordedCue } from './recordedAudio';

const MUTE_STORAGE_KEY = 'iar_audio_muted';

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let ambienceStarted = false;
let roomAudioRequested = false;
let volume = 0.5;
const roomRecordings = new Set<AudioBufferSourceNode>();
let roomAmbienceSources: AudioScheduledSourceNode[] = [];
let roomAmbienceBus: GainNode | null = null;
let buzzTimer: number | null = null;
let ambientTimers: number[] = [];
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

export function getAudioVolume(): number {
  return volume;
}

export function setAudioVolume(level: number): void {
  volume = level;
  if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 2 * level, ctx.currentTime, 0.04);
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
    masterGain.gain.setTargetAtTime(nextMuted ? 0 : 2 * volume, ctx.currentTime, 0.04);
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
  if (!nextMuted && roomAudioRequested) unlockAudio();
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
      masterGain.gain.value = muted ? 0 : 2 * volume;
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

  roomAmbienceSources = [osc60, osc120];
  void recordingReady('ventilation').then(() => {
    if (roomAmbienceBus !== room) return;
    const ventilation = playRecording(c, room, 'ventilation', { level: 0, loop: true });
    if (!ventilation) return;
    ventilation.gain.gain.linearRampToValueAtTime(0.18, c.currentTime + 1.5);
    roomAmbienceSources.push(ventilation.source);
  });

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

  function scheduleRoomDetail(cue: 'mechanical-detail' | 'distant-footsteps', min: number, spread: number, level: number) {
    let timer: number;
    function schedule() {
      timer = window.setTimeout(() => {
        ambientTimers = ambientTimers.filter(id => id !== timer);
        if (roomAmbienceBus !== room) return;
        if (!muted && c.state === 'running') playRecording(c, room, cue, { level });
        schedule();
      }, min + Math.random() * spread);
      ambientTimers.push(timer);
    }
    schedule();
  }
  scheduleRoomDetail('mechanical-detail', 26000, 35000, 0.22);
  scheduleRoomDetail('distant-footsteps', 35000, 48000, 0.19);
}

export function stopRoomAmbience(): void {
  roomAudioRequested = false;
  if (buzzTimer !== null) window.clearTimeout(buzzTimer);
  buzzTimer = null;
  ambientTimers.forEach(id => window.clearTimeout(id));
  ambientTimers = [];
  roomAmbienceBus?.disconnect();
  roomAmbienceBus = null;
  for (const source of roomAmbienceSources) source.stop();
  roomAmbienceSources = [];
  for (const source of roomRecordings) source.stop();
  roomRecordings.clear();
  ambienceStarted = false;
}

export function unlockAudio(): void {
  roomAudioRequested = true;
  preloadRecordedAudio();
  if (muted) return;
  const audio = getContext();
  if (audio && !ambienceStarted) startAmbience();
}

export function playRoomRecording(cue: RecordedCue, level: number, delay = 0, offset = 0) {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const playback = playRecording(audio.ctx, audio.out, cue, {
    level, when: audio.ctx.currentTime + delay, offset,
  });
  if (!playback) return;
  const { source } = playback;
  roomRecordings.add(source);
  source.addEventListener('ended', () => roomRecordings.delete(source), { once: true });
  return () => {
    if (roomRecordings.delete(source)) source.stop();
  };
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
  playRoomRecording('stamp-impact', 0.86);
}

export function playStampPickupSound(): void {
  playRoomRecording('stamp-pickup', 0.66);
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

export function playPaperSound(): void {
  playRoomRecording('paper-pickup', 0.45);
}

export function playPaperRustleSound(): void {
  playRoomRecording('paper-rustle', 0.34);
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

export function playPageTurnSound(): void {
  playRoomRecording('page-turn', 0.34);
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
    // Room motion cues follow the shared presentation timeline.
    // The legacy chair-scrape cue is intentionally silent.
    case 'sfx.stamp_impact':
      playStampImpactSound();
      break;
    case 'sfx.stamp_pickup':
      playStampPickupSound();
      break;
    case 'sfx.paper_pickup':
      playPaperSound();
      break;
    case 'sfx.paper_rustle':
      playPaperRustleSound();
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
