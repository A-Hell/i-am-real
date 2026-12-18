import { assetUrl } from './assets';
import { getAudioPlaybackContext } from './audio';

const cues = ['crt-startup', 'desk-slam', 'ending-theme', 'heartbeat', 'receiver-pickup',
  'telephone-line', 'telephone-ring', 'title-impact'] as const;
type EndingCue = typeof cues[number];
const buffers = new Map<EndingCue, AudioBuffer>();
let loading: Promise<unknown> | undefined;
let volumeMultiplier = 1;

export function setEndingVolume(volume: number) {
  volumeMultiplier = volume / 0.5;
}

export function preloadEndingAudio() {
  const audio = getAudioPlaybackContext();
  if (!audio || loading) return;
  loading = Promise.allSettled(cues.map(async cue => {
    const response = await fetch(assetUrl(`audio/ending/${cue}.ogg`));
    if (!response.ok) return;
    buffers.set(cue, await audio.ctx.decodeAudioData(await response.arrayBuffer()));
  }));
}

export function createEndingAudio() {
  const active = new Set<AudioBufferSourceNode>();
  function play(cue: EndingCue, volume = 1, loop = false) {
    const buffer = buffers.get(cue);
    if (!buffer) return;
    const audio = getAudioPlaybackContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = volume * volumeMultiplier;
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
      gain.gain.linearRampToValueAtTime(target * volumeMultiplier, now + seconds);
    };
  }
  function stop() {
    for (const source of active) source.stop();
    active.clear();
  }
  return { play, stop };
}
