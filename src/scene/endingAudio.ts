import { decodeAudioAsset } from './runtimeAssets';
import { getAudioPlaybackContext } from './audio';

const cues = ['crt-startup', 'desk-slam', 'ending-theme', 'heartbeat', 'receiver-pickup',
  'telephone-line', 'telephone-ring', 'title-impact'] as const;
type EndingCue = typeof cues[number];
const endingPath = (cue: EndingCue) => `audio/ending/${cue}.ogg`;
export const endingAudioPaths = cues.map(endingPath);
const buffers = new Map<EndingCue, AudioBuffer>();
let loading: Promise<unknown> | undefined;

export function preloadEndingAudio() {
  return loading ??= Promise.allSettled(cues.map(async cue => {
    buffers.set(cue, await decodeAudioAsset(endingPath(cue)));
  })).then(results => {
    if (results.some(result => result.status === 'rejected')) loading = undefined;
  });
}

export function createEndingAudio() {
  const active = new Set<AudioBufferSourceNode>();
  function play(cue: EndingCue, volume = 1, loop = false) {
    const buffer = buffers.get(cue);
    if (!buffer) return;
    const audio = getAudioPlaybackContext();
    if (!audio) return;
    const { ctx } = audio;
    const out = cue === 'ending-theme' ? audio.music : audio.sfx;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.buffer = buffer;
    source.loop = loop;
    source.connect(gain).connect(out);
    active.add(source);
    source.onended = () => {
      active.delete(source);
      source.disconnect();
      gain.disconnect();
    };
    source.start();
    return (target: number, seconds: number) => {
      const now = ctx.currentTime;
      gain.gain.cancelAndHoldAtTime(now);
      gain.gain.linearRampToValueAtTime(target, now + seconds);
    };
  }
  function stop() {
    for (const source of active) source.stop();
    active.clear();
  }
  return { play, stop };
}
