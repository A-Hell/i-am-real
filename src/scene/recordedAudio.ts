import { decodeAudioAsset } from './runtimeAssets';

export const roomSteps = ['subjects-step-01', 'subjects-step-02', 'subjects-step-03',
  'subjects-step-04', 'subjects-step-05', 'subjects-step-06'] as const;

const files = {
  'stamp-impact': 'desk/stamp-impact',
  'stamp-pickup': 'desk/stamp-pickup',
  'paper-pickup': 'desk/paper-pickup',
  'paper-rustle': 'desk/paper-rustle',
  'page-turn': 'desk/page-turn',
  'room-door-open': 'doors/room-door-open',
  'room-door-close': 'doors/room-door-close',
  'menu-handle': 'doors/menu-handle',
  'menu-latch': 'doors/menu-latch',
  'officer-step-01': 'steps/officer-step-01',
  'officer-step-02': 'steps/officer-step-02',
  'subjects-step-01': 'steps/subjects-step-01',
  'subjects-step-02': 'steps/subjects-step-02',
  'subjects-step-03': 'steps/subjects-step-03',
  'subjects-step-04': 'steps/subjects-step-04',
  'subjects-step-05': 'steps/subjects-step-05',
  'subjects-step-06': 'steps/subjects-step-06',
  ventilation: 'ambience/ventilation',
  'distant-footsteps': 'ambience/distant-footsteps',
  'mechanical-detail': 'ambience/mechanical-detail',
  theme: 'music/main-theme-preserving-humanity',
} as const;

export type RecordedCue = keyof typeof files;
const buffers = new Map<RecordedCue, AudioBuffer>();
const pending = new Map<RecordedCue, Promise<AudioBuffer | undefined>>();
export const recordingPath = (cue: RecordedCue) => `audio/ph08/${files[cue]}.ogg`;
export const recordedPaths = (Object.keys(files) as RecordedCue[]).map(recordingPath);

export function preloadRecordedAudio() {
  for (const cue of Object.keys(files) as RecordedCue[]) {
    if (pending.has(cue)) continue;
    const task = decodeAudioAsset(recordingPath(cue)).then(buffer => {
      buffers.set(cue, buffer);
      return buffer;
    }).catch(() => { pending.delete(cue); return undefined; });
    pending.set(cue, task);
  }
}

export const recordingReady = (cue: RecordedCue) => pending.get(cue) ?? Promise.resolve(undefined);

export function playRecording(ctx: AudioContext, output: AudioNode, cue: RecordedCue, {
  level, when = ctx.currentTime, offset = 0, loop = false,
}: { level: number; when?: number; offset?: number; loop?: boolean }) {
  const buffer = buffers.get(cue);
  if (!buffer) return;
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = offset > 0 ? 0 : level;
  if (offset > 0) {
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(level, when + 0.003);
  }
  source.buffer = buffer;
  source.loop = loop;
  source.connect(gain).connect(output);
  source.addEventListener('ended', () => {
    source.disconnect();
    gain.disconnect();
  }, { once: true });
  source.start(when, offset);
  return { source, gain };
}
