import { useEffect, useRef, useState } from 'react';
import { getAudioSettings, subscribeAudioSettings } from '../scene/audio';
import { getDisplaySettings, subscribeDisplaySettings } from '../scene/displaySettings';
import { assetUrl } from '../scene/runtimeAssets';
import { broadcastMixPath, loadBroadcast, type BroadcastTimeline } from '../scene/broadcastAssets';
import { broadcastCaption, createBroadcastRenderer } from '../scene/broadcastRenderer';
import { stageStyle } from '../scene/geometry';
import '../styles/opening-broadcast.css';

export function OpeningBroadcast({ onDone }: { onDone: (allowMenuAudio: boolean) => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const finishIntro = useRef<(gesture: boolean) => void>();
  const skip = useRef<HTMLButtonElement>(null);
  const finished = useRef(false);
  const done = useRef(onDone);
  done.current = onDone;
  const [status, setStatus] = useState<'loading' | 'playing' | 'silent'>('loading');
  const [caption, setCaption] = useState('');

  useEffect(() => {
    const media = audio.current!;
    const view = stage.current!;
    const abort = new AbortController();
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    let reduce = preference.matches || !getDisplaySettings().cameraMovement;
    let timeline: BroadcastTimeline | undefined;
    let renderer: ReturnType<typeof createBroadcastRenderer> | undefined;
    let frame = 0;
    let audioDeadline = 0;
    let startedAt = 0;
    let generation = 0;
    let clock: 'waiting' | 'silent' | 'audio' = 'waiting';
    let audible = false;
    let attemptInProgress = false;
    let lastCaption = '';
    let lastFrame = -1;
    let lastReduced = reduce;

    function releaseAudio() {
      media.pause();
      media.removeAttribute('src');
      media.load();
    }

    function position(now: number) {
      if (clock === 'audio') return media.currentTime;
      if (clock === 'silent') return Math.max(0, (now - startedAt) / 1000);
      return 0;
    }

    function finish(gesture: boolean) {
      if (finished.current || abort.signal.aborted) return;
      finished.current = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(audioDeadline);
      generation++;
      releaseAudio();
      abort.abort();
      done.current(gesture || audible);
    }

    function draw(now: number) {
      if (finished.current || abort.signal.aborted) return;
      const time = Math.min(timeline!.duration, position(now));
      if (time >= timeline!.duration) {
        finish(false);
        return;
      }
      const currentCaption = broadcastCaption(time, timeline!.lines, timeline!.captionSplits);
      if (currentCaption !== lastCaption) {
        lastCaption = currentCaption;
        setCaption(currentCaption);
      }
      if (time !== lastFrame || reduce !== lastReduced) {
        renderer!.render(time, reduce);
        view.dataset.broadcastTime = time.toFixed(3);
        lastFrame = time;
        lastReduced = reduce;
      }
      frame = requestAnimationFrame(draw);
    }

    function silent(from: number) {
      window.clearTimeout(audioDeadline);
      generation++;
      clock = 'silent';
      startedAt = performance.now() - 1000 * from;
      media.pause();
      attemptInProgress = false;
      setStatus('silent');
    }

    function applyMix() {
      const settings = getAudioSettings();
      const level = Math.min(1, 2 * settings.masterVolume * settings.musicVolume);
      media.volume = level;
      media.muted = settings.masterMuted || !settings.musicEnabled || level === 0;
      if (media.muted && (clock === 'audio' || attemptInProgress)) silent(position(performance.now()));
    }

    function startAudio() {
      if (finished.current || abort.signal.aborted || !timeline) return;
      const token = ++generation;
      if (media.muted || media.error) {
        silent(0);
        return;
      }
      attemptInProgress = true;
      audioDeadline = window.setTimeout(() => { if (generation === token) silent(0); }, 1400);
      void media.play().then(() => {
        if (finished.current || abort.signal.aborted || generation !== token) return;
        window.clearTimeout(audioDeadline);
        audible = true;
        attemptInProgress = false;
        clock = 'audio';
        setStatus('playing');
      }).catch(() => {
        if (generation === token && !abort.signal.aborted) silent(0);
      });
    }

    const mediaEnded = () => {
      if (clock !== 'audio') return;
      if (media.currentTime >= (timeline?.duration ?? Infinity) - 0.018) finish(false);
      else silent(media.currentTime);
    };
    const mediaFailed = () => {
      if (timeline && (clock === 'audio' || attemptInProgress)) silent(position(performance.now()));
    };
    const updateReduced = () => { reduce = preference.matches || !getDisplaySettings().cameraMovement; };
    const displayUnsubscribe = subscribeDisplaySettings(updateReduced);
    const mixUnsubscribe = subscribeAudioSettings(applyMix);
    preference.addEventListener('change', updateReduced);
    media.addEventListener('ended', mediaEnded);
    media.addEventListener('error', mediaFailed);
    media.src = assetUrl(broadcastMixPath);
    applyMix();
    finishIntro.current = finish;
    skip.current?.focus({ preventScroll: true });

    // A slow or missing plate must always allow the player to exit.
    const loadDeadline = window.setTimeout(() => finish(false), 10000);
    void loadBroadcast(abort.signal).then(({ timing, images }) => {
      if (abort.signal.aborted) return;
      window.clearTimeout(loadDeadline);
      timeline = timing;
      renderer = createBroadcastRenderer(canvas.current!, images, timing);
      renderer.render(0, reduce);
      startAudio();
      frame = requestAnimationFrame(draw);
    }).catch(() => {
      if (!abort.signal.aborted) finish(false);
    });

    return () => {
      abort.abort();
      cancelAnimationFrame(frame);
      window.clearTimeout(loadDeadline);
      window.clearTimeout(audioDeadline);
      preference.removeEventListener('change', updateReduced);
      media.removeEventListener('ended', mediaEnded);
      media.removeEventListener('error', mediaFailed);
      releaseAudio();
      mixUnsubscribe();
      displayUnsubscribe();
      finishIntro.current = undefined;
    };
  }, []);

  return (
    <main className="broadcast-viewport" aria-label="Opening broadcast">
      <div ref={stage} className="broadcast-stage" style={stageStyle} data-broadcast-state={status}>
        <canvas ref={canvas} aria-label="Public information broadcast" />
        <audio ref={audio} preload="auto" />
        {status === 'loading' && <p className="broadcast-loading" role="status">Loading broadcast…</p>}
        <p className="broadcast-caption">{caption}</p>
        <button ref={skip} className="broadcast-skip" type="button" onClick={() => finishIntro.current?.(true)}>Skip Intro</button>
      </div>
    </main>
  );
}
