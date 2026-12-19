import { getAudioPlaybackContext, isAudioMuted } from './audio';
import { playRecording, preloadRecordedAudio, recordingReady, type RecordedCue } from './recordedAudio';

const menuMix = {
  'distant-footsteps': 0.23,
  'mechanical-detail': 0.28,
  'officer-step-01': 0.54,
  'officer-step-02': 0.59,
  'menu-handle': 0.66,
  'menu-latch': 0.83,
} as const;
type MenuEffect = keyof typeof menuMix;

export function createMenuAudio() {
  preloadRecordedAudio();
  const active = new Set<AudioBufferSourceNode>();
  const timers = new Set<number>();
  let context: ReturnType<typeof getAudioPlaybackContext> = null;
  let phase: 'idle' | 'opening' | 'cut' | 'disposed' = 'idle';
  let waiting = false;
  let atmosphereStarted = false;
  let music: ReturnType<typeof playRecording>;

  function play(
    cue: RecordedCue,
    level: number,
    offset = 0,
    loop = false,
    channel: 'music' | 'ambience' | 'sfx' = 'sfx',
  ) {
    if (!context) return;
    const target = context[channel];
    const playback = playRecording(context.ctx, target, cue, { level, offset, loop });
    if (!playback) return;
    active.add(playback.source);
    playback.source.addEventListener('ended', () => active.delete(playback.source), { once: true });
    return playback;
  }

  function clearTimers() {
    timers.forEach(id => window.clearTimeout(id));
    timers.clear();
  }

  function schedule(cue: 'mechanical-detail' | 'distant-footsteps', first: number, spread: number) {
    function next(base: number) {
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        if (phase !== 'idle') return;
        effect(cue);
        next(29000);
      }, base + Math.random() * spread);
      timers.add(timer);
    }
    next(first);
  }

  async function activate(fadeSeconds = 1.2) {
    if (phase !== 'idle' || isAudioMuted()) return;
    context = getAudioPlaybackContext();
    if (!context || waiting || atmosphereStarted) return;
    waiting = true;
    await Promise.all([recordingReady('theme'), recordingReady('ventilation')]);
    waiting = false;
    if (phase !== 'idle' || isAudioMuted()) return;
    atmosphereStarted = true;
    const now = context.ctx.currentTime;
    const vent = play('ventilation', 0, 0, true, 'ambience');
    vent?.gain.gain.setValueAtTime(0, now);
    vent?.gain.gain.linearRampToValueAtTime(0.17, now + fadeSeconds);
    music = play('theme', 0, 0, true, 'music');
    music?.gain.gain.setValueAtTime(0, now);
    music?.gain.gain.linearRampToValueAtTime(0.24, now + fadeSeconds);
    schedule('distant-footsteps', 6000, 2000);
    schedule('mechanical-detail', 19000, 8000);
  }

  function effect(cue: MenuEffect, offset = 0) {
    const channel = cue === 'distant-footsteps' || cue === 'mechanical-detail' ? 'ambience' : 'sfx';
    if (phase !== 'disposed' && !isAudioMuted()) play(cue, menuMix[cue], offset, false, channel);
  }

  function begin(reduced: boolean) {
    if (phase !== 'idle') return;
    if (!isAudioMuted()) context = getAudioPlaybackContext();
    phase = 'opening';
    clearTimers();
    if (!context || !music) return;
    const now = context.ctx.currentTime;
    const end = now + (reduced ? 0.24 : 1.5);
    music.gain.gain.cancelAndHoldAtTime(now);
    music.gain.gain.linearRampToValueAtTime(0, end);
    music.source.stop(end);
  }

  function stopSources() {
    for (const source of active) source.stop();
    active.clear();
  }

  function cut() {
    phase = 'cut';
    clearTimers();
    stopSources();
    // Leave the four milliseconds of attack before the measured 42 ms contact.
    effect('menu-latch', 0.038);
  }

  function dispose() {
    phase = 'disposed';
    clearTimers();
    stopSources();
  }

  return { activate, effect, begin, cut, dispose };
}
