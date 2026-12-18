import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { getAudioVolume, isAudioMuted, setAudioMuted, setAudioVolume } from '../scene/audio';
import { menuArtwork } from '../scene/menuAssets';
import { createMenuAudio } from '../scene/menuAudio';
import {
  applyMenuCamera, approachCamera, CENTER_CAMERA, clampUnit, ease, HAND_PIVOT, HAND_SCALE,
  HAND_SIZE, MENU_HEIGHT, MENU_KNOB, MENU_WIDTH, OPENING,
} from '../scene/menuMotion';
import '../styles/main-menu.css';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const handStyle = {
  width: HAND_SIZE * HAND_SCALE,
  height: HAND_SIZE * HAND_SCALE,
  left: MENU_KNOB.x - HAND_PIVOT.x * HAND_SCALE,
  top: MENU_KNOB.y - HAND_PIVOT.y * HAND_SCALE,
  transformOrigin: `${HAND_PIVOT.x * HAND_SCALE}px ${HAND_PIVOT.y * HAND_SCALE}px`,
};

interface OpeningRun {
  start: number;
  camera: typeof CENTER_CAMERA;
  motion: boolean;
  cutAt?: number;
  useGrip?: boolean;
  roomVisible: boolean;
  played: Set<string>;
}

export function MainMenu({ onBegin, onCut, onComplete }: {
  onBegin: () => void;
  onCut: () => void;
  onComplete: () => void;
}) {
  const viewport = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const lamp = useRef<HTMLDivElement>(null);
  const reach = useRef<HTMLImageElement>(null);
  const grip = useRef<HTMLImageElement>(null);
  const blackout = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const tracking = useRef({ x: 0, y: 0 });
  const camera = useRef(CENTER_CAMERA);
  const run = useRef<OpeningRun>();
  const audio = useRef<ReturnType<typeof createMenuAudio>>();

  const [hallwayReady, setHallwayReady] = useState(false);
  const [opening, setOpening] = useState(false);
  const [panel, setPanel] = useState<'settings' | 'credits' | null>(null);
  const [sound, setSound] = useState(() => !isAudioMuted());
  const [volume, setVolume] = useState(getAudioVolume);
  const [cameraMovement, setCameraMovement] = useState(true);
  const [systemReduced, setSystemReduced] = useState(() => matchMedia(reducedMotionQuery).matches);
  const motion = cameraMovement && !systemReduced;

  useLayoutEffect(() => {
    const frame = viewport.current!;
    const artwork = stage.current!;
    function fit() {
      const scale = Math.min(frame.clientWidth / MENU_WIDTH, frame.clientHeight / MENU_HEIGHT);
      artwork.style.setProperty('--menu-fit', String(scale));
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const preference = matchMedia(reducedMotionQuery);
    const update = () => setSystemReduced(preference.matches);
    preference.addEventListener('change', update);
    update();
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const playback = createMenuAudio();
    audio.current = playback;
    const activate = () => { void playback.activate(); };
    window.addEventListener('pointerdown', activate, { passive: true });
    window.addEventListener('keydown', activate, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', activate);
      window.removeEventListener('keydown', activate);
      playback.dispose();
    };
  }, []);

  useLayoutEffect(() => {
    if (!panel) return;
    dialog.current?.showModal();
    back.current?.focus();
  }, [panel]);

  useLayoutEffect(() => {
    const hallway = world.current!;
    const light = lamp.current!;
    const frame = viewport.current!;
    const art = stage.current!;
    const curtain = blackout.current!;
    const reaching = reach.current!;
    const gripping = grip.current!;
    let previous = performance.now();
    let raf = 0;

    function render(now: number) {
      const dt = now - previous;
      previous = now;
      const active = run.current;
      if (!active) {
        const follow = motion && !dialog.current?.open;
        const drift = tracking.current;
        const smoothing = 1 - Math.exp(-dt / 115);
        drift.x += ((follow ? pointer.current.x : 0) - drift.x) * smoothing;
        drift.y += ((follow ? pointer.current.y : 0) - drift.y) * smoothing;
        camera.current = motion ? {
          ...CENTER_CAMERA,
          x: CENTER_CAMERA.x + drift.x,
          y: CENTER_CAMERA.y + drift.y + (follow ? Math.sin(now * 0.0012) * 1.25 : 0),
          rotation: drift.x * 0.009,
        } : CENTER_CAMERA;
        applyMenuCamera(hallway, camera.current);
        const intensity = motion ? 0.76 + 0.018 * Math.sin(now * 0.0011)
          + 0.035 * Math.sin(now * 0.0039) ** 9 : 0.76;
        light.style.opacity = String(intensity);
        if (motion) raf = requestAnimationFrame(render);
        return;
      }

      const elapsed = now - active.start;
      const animate = active.motion && motion;
      const cutTime = active.motion ? OPENING.cut : 300;
      if (active.cutAt === undefined) {
        if (elapsed >= cutTime) {
          active.cutAt = now;
          curtain.style.opacity = '1';
          art.style.visibility = 'hidden';
          frame.dataset.menuPhase = 'blackout';
          audio.current?.cut();
          onCut();
        } else if (animate) {
          applyMenuCamera(hallway, approachCamera(active.camera, elapsed));
          if (elapsed >= 450 && elapsed < 600 && !active.played.has('officer-step-01')) {
            active.played.add('officer-step-01');
            audio.current?.effect('officer-step-01', 0.075);
          }
          if (elapsed >= 1030 && elapsed < 1180 && !active.played.has('officer-step-02')) {
            active.played.add('officer-step-02');
            audio.current?.effect('officer-step-02', 0.075);
          }
          if (elapsed >= OPENING.contact) {
            const turn = ease((elapsed - OPENING.contact) / (OPENING.cut - OPENING.contact));
            active.useGrip ??= gripping.complete && gripping.naturalWidth > 0;
            if (active.useGrip) {
              reaching.style.opacity = '0';
              gripping.style.opacity = '1';
              gripping.style.transform = `rotate(${-11 * turn}deg)`;
            } else if (reaching.complete && reaching.naturalWidth > 0) {
              reaching.style.opacity = '1';
              reaching.style.transform = 'none';
            }
            if (!active.played.has('handle')) {
              active.played.add('handle');
              audio.current?.effect('menu-handle');
            }
          } else if (elapsed >= OPENING.reach && reaching.complete && reaching.naturalWidth > 0) {
            const reachProgress = ease((elapsed - OPENING.reach) / (OPENING.contact - OPENING.reach));
            reaching.style.opacity = String(clampUnit(reachProgress * 5));
            reaching.style.transform = `translate(${-160 * (1 - reachProgress)}px, ${180 * (1 - reachProgress)}px)`;
          }
        }
      } else {
        const sinceCut = now - active.cutAt;
        const fadeTime = animate ? OPENING.fade : 400;
        if (sinceCut >= OPENING.blackout) {
          if (!active.roomVisible) {
            frame.dataset.menuPhase = 'room-fade';
            active.roomVisible = true;
          }
          const progress = (sinceCut - OPENING.blackout) / fadeTime;
          curtain.style.opacity = String(1 - ease(progress));
          if (progress >= 1) {
            audio.current?.dispose();
            onComplete();
            return;
          }
        }
      }
      raf = requestAnimationFrame(render);
    }

    render(previous);
    return () => cancelAnimationFrame(raf);
  }, [motion, onComplete, onCut, opening]);

  function trackCamera(event: PointerEvent<HTMLDivElement>) {
    if (!motion || run.current || event.pointerType === 'touch') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: (clampUnit((event.clientX - bounds.left) / bounds.width) * 2 - 1) * 12,
      y: (clampUnit((event.clientY - bounds.top) / bounds.height) * 2 - 1) * 7,
    };
  }

  function begin() {
    if (run.current || dialog.current?.open) return;
    audio.current?.begin(!motion);
    run.current = { start: performance.now(), camera: camera.current, motion, roomVisible: false, played: new Set() };
    viewport.current!.dataset.menuPhase = 'opening';
    setOpening(true);
    onBegin();
  }

  function openPanel(next: 'settings' | 'credits') {
    if (run.current) return;
    if (panel === next) {
      dialog.current?.showModal();
      back.current?.focus();
    } else {
      setPanel(next);
    }
  }

  return (
    <main ref={viewport} className="main-menu-viewport" data-menu-phase="idle" aria-label="I am real main menu">
      <div ref={stage} className="main-menu-stage" style={{ width: MENU_WIDTH, height: MENU_HEIGHT }}
        onPointerMove={trackCamera} onPointerLeave={() => { pointer.current = { x: 0, y: 0 }; }}>
        <div ref={world} className="main-menu-world">
          <img className="main-menu-plate" src={menuArtwork.hallway} alt="Closed interrogation room door in a dim hallway"
            draggable={false} onLoad={() => setHallwayReady(true)} onError={() => setHallwayReady(true)} />
          <div className="menu-light-falloff" aria-hidden="true" />
          <div ref={lamp} className="menu-lamp" aria-hidden="true" />
          <nav className="main-menu-nav" aria-label="Main menu" aria-hidden={opening || undefined}
            data-loading={!hallwayReady}>
            <img className="main-menu-logo" src={menuArtwork.logo} alt="I AM REAL!" draggable={false} />
            <button type="button" className="main-menu-choice main-menu-primary" disabled={!hallwayReady || opening} onClick={begin}>Begin Shift</button>
            <button type="button" className="main-menu-choice" disabled={!hallwayReady || opening} onClick={() => openPanel('settings')}>Settings</button>
            <button type="button" className="main-menu-choice" disabled={!hallwayReady || opening} onClick={() => openPanel('credits')}>Credits</button>
          </nav>
          <img ref={reach} className="opening-hand" style={handStyle} src={menuArtwork.reach} alt="" draggable={false} />
          <img ref={grip} className="opening-hand" style={handStyle} src={menuArtwork.grip} alt="" draggable={false} />
        </div>
        <div className="main-menu-vignette" aria-hidden="true" />
        <dialog ref={dialog} className="main-menu-dialog" aria-labelledby="main-menu-dialog-title">
          {panel && (
            <div className="main-menu-panel">
              <h2 id="main-menu-dialog-title">{panel === 'settings' ? 'Settings' : 'Credits'}</h2>
              {panel === 'settings' ? (
                <>
                  <label>Sound effects<input type="checkbox" checked={sound} onChange={event => {
                    setSound(event.target.checked);
                    setAudioMuted(!event.target.checked);
                    if (event.target.checked) void audio.current?.activate();
                  }} /></label>
                  <label>Volume<input type="range" min="0" max="1" step="0.05" value={volume} onChange={event => {
                    const level = Number(event.target.value);
                    setVolume(level);
                    setAudioVolume(level);
                  }} /></label>
                  <label>Camera movement<input type="checkbox" checked={motion} disabled={systemReduced}
                    onChange={event => setCameraMovement(event.target.checked)} /></label>
                </>
              ) : (
                <>
                  <p>I am real.</p>
                  <p>Creative Director — Armaghan</p>
                  <p>Final game credits pending approval.</p>
                </>
              )}
              <button type="button" ref={back} onClick={() => dialog.current?.close()}>Back</button>
            </div>
          )}
        </dialog>
      </div>
      <div ref={blackout} className="opening-blackout" aria-hidden="true" />
    </main>
  );
}
