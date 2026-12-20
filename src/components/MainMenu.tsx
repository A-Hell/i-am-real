import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { assetUrl, documentPaperPath, resolveDocumentSeal } from '../scene/assets';
import { getAudioSettings, playPaperRustleSound, subscribeAudioSettings, updateAudioSettings } from '../scene/audio';
import { getDisplaySettings, subscribeDisplaySettings, updateDisplaySettings } from '../scene/displaySettings';
import { menuArtwork } from '../scene/menuAssets';
import { createMenuAudio } from '../scene/menuAudio';
import {
  applyMenuCamera, approachCamera, CENTER_CAMERA, clampUnit, ease, HAND_PIVOT, HAND_SCALE,
  HAND_SIZE, MENU_HEIGHT, MENU_KNOB, MENU_WIDTH, OPENING,
} from '../scene/menuMotion';
import { FeedbackForm, type FeedbackContextMeta } from './FeedbackForm';
import '../styles/main-menu.css';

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

export function MainMenu({
  hasSavedShift = false,
  feedbackPromptMeta = null,
  onDismissFeedback,
  onContinue,
  onBegin,
  onCut,
  onComplete,
  onCredits,
  startAudioOnMount = false,
}: {
  hasSavedShift?: boolean;
  feedbackPromptMeta?: FeedbackContextMeta | null;
  onDismissFeedback?: () => void;
  onContinue?: () => void;
  onBegin: () => void;
  onCut: () => void;
  onComplete: () => void;
  onCredits?: () => void;
  startAudioOnMount?: boolean;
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
  const introAudio = useRef(startAudioOnMount);

  const [hallwayReady, setHallwayReady] = useState(false);
  const [opening, setOpening] = useState(false);
  const [panel, setPanel] = useState<'settings' | 'confirm-new-shift' | 'feedback-invite' | 'feedback-form' | null>(null);
  const [audioSettings, setAudioSettings] = useState(getAudioSettings);
  const [displaySettings, setDisplaySettings] = useState(getDisplaySettings);
  const motion = displaySettings.cameraMovement;

  useEffect(() => subscribeAudioSettings(setAudioSettings), []);
  useEffect(() => subscribeDisplaySettings(setDisplaySettings), []);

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
    const playback = createMenuAudio();
    audio.current = playback;
    const activate = (fadeSeconds?: number) => { void playback.activate(fadeSeconds); };
    if (introAudio.current) activate(1.62);
    const onGesture = () => activate();
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
      playback.dispose();
    };
  }, []);

  useLayoutEffect(() => {
    if (!panel) return;
    if (!dialog.current?.open) dialog.current?.showModal();
    back.current?.focus();
  }, [panel]);

  useEffect(() => {
    if (!feedbackPromptMeta || opening || panel !== null) return;
    const timer = window.setTimeout(() => {
      playPaperRustleSound();
      setPanel('feedback-invite');
    }, 1850);
    return () => window.clearTimeout(timer);
  }, [feedbackPromptMeta, opening, panel]);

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
          if (elapsed >= 375 && elapsed < 525 && !active.played.has('officer-step-01')) {
            active.played.add('officer-step-01');
            audio.current?.effect('officer-step-01');
          }
          if (elapsed >= 955 && elapsed < 1105 && !active.played.has('officer-step-02')) {
            active.played.add('officer-step-02');
            audio.current?.effect('officer-step-02');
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

  function startOpening(action: () => void) {
    if (run.current || dialog.current?.open) return;
    audio.current?.begin(!motion);
    run.current = { start: performance.now(), camera: camera.current, motion, roomVisible: false, played: new Set() };
    viewport.current!.dataset.menuPhase = 'opening';
    setOpening(true);
    action();
  }

  function handleContinueClick() {
    startOpening(() => { (onContinue ?? onBegin)(); });
  }

  function handleBeginClick() {
    if (run.current || dialog.current?.open) return;
    if (hasSavedShift) {
      openDialog('confirm-new-shift');
      return;
    }
    startOpening(onBegin);
  }

  function confirmBeginNewShift() {
    dialog.current?.close();
    setPanel(null);
    startOpening(onBegin);
  }

  function openDialog(next: 'settings' | 'confirm-new-shift' | 'feedback-invite' | 'feedback-form') {
    if (run.current) return;
    if (panel === next) {
      if (!dialog.current?.open) dialog.current?.showModal();
      back.current?.focus();
    } else {
      setPanel(next);
    }
  }

  function closeFeedback() {
    dialog.current?.close();
    setPanel(null);
    onDismissFeedback?.();
  }

  return (
    <main
      ref={viewport}
      className="main-menu-viewport"
      data-menu-phase="idle"
      data-returning={feedbackPromptMeta ? 'true' : undefined}
      aria-label="I am real main menu"
    >
      <div ref={stage} className="main-menu-stage" style={{ width: MENU_WIDTH, height: MENU_HEIGHT }}
        onPointerMove={trackCamera} onPointerLeave={() => { pointer.current = { x: 0, y: 0 }; }}>
        <div ref={world} className="main-menu-world">
          <img className="main-menu-plate" src={menuArtwork('hallway')} alt="Closed interrogation room door in a dim hallway"
            draggable={false} onLoad={() => setHallwayReady(true)} onError={() => setHallwayReady(true)} />
          <div className="menu-light-falloff" aria-hidden="true" />
          <div ref={lamp} className="menu-lamp" aria-hidden="true" />
          <nav className="main-menu-nav" aria-label="Main menu" aria-hidden={opening || undefined}
            data-loading={!hallwayReady} data-has-save={hasSavedShift}>
            <img className="main-menu-logo" src={menuArtwork('logo')} alt="I AM REAL!" draggable={false} />
            {hasSavedShift ? (
              <>
                <button type="button" className="main-menu-choice main-menu-primary" disabled={!hallwayReady || opening} onClick={handleContinueClick}>Continue Shift</button>
                <button type="button" className="main-menu-choice" disabled={!hallwayReady || opening} onClick={handleBeginClick}>Begin Shift</button>
              </>
            ) : (
              <button type="button" className="main-menu-choice main-menu-primary" disabled={!hallwayReady || opening} onClick={handleBeginClick}>Begin Shift</button>
            )}
            <button type="button" className="main-menu-choice" disabled={!hallwayReady || opening} onClick={() => openDialog('settings')}>Settings</button>
            <button type="button" className="main-menu-choice" disabled={!hallwayReady || opening} onClick={() => {
              if (!onCredits || run.current) return;
              audio.current?.dispose();
              onCredits();
            }}>Credits</button>
          </nav>
          <img ref={reach} className="opening-hand" style={handStyle} src={menuArtwork('reach')} alt="" draggable={false} />
          <img ref={grip} className="opening-hand" style={handStyle} src={menuArtwork('grip')} alt="" draggable={false} />
        </div>
        <div className="main-menu-vignette" aria-hidden="true" />
        <dialog
          ref={dialog}
          className="main-menu-dialog"
          aria-labelledby="main-menu-dialog-title"
          onClose={() => {
            if (panel === 'feedback-invite' || panel === 'feedback-form') {
              onDismissFeedback?.();
            }
            setPanel(null);
          }}
        >
          {panel === 'feedback-invite' && feedbackPromptMeta && (
            <div
              className="hra-settings-folder hra-confirm-folder"
              style={{ '--hra-paper': `url('${assetUrl(documentPaperPath)}')` } as React.CSSProperties}
            >
              <div className="hra-settings-clip" aria-hidden="true" />
              <div className="hra-settings-panel hra-confirm-panel">
                <header className="hra-settings-header">
                  <div className="hra-settings-brand">
                    <img src={resolveDocumentSeal('hra')} alt="" draggable={false} />
                    <div>
                      <p className="hra-settings-kicker">Human Recognition Authority</p>
                      <p className="hra-settings-sub">Post-Shift Debrief</p>
                    </div>
                  </div>
                </header>
                <h2 id="main-menu-dialog-title" className="hra-settings-title">Share Feedback?</h2>
                <p className="hra-confirm-copy">
                  Thank you for playing! Please consider giving us a short feedback — it helps us improve the game a lot.
                </p>
                <footer className="hra-confirm-footer">
                  <button
                    type="button"
                    className="hra-back-button"
                    ref={back}
                    onClick={closeFeedback}
                  >
                    No Thanks
                  </button>
                  <button
                    type="button"
                    className="hra-confirm-primary"
                    onClick={() => setPanel('feedback-form')}
                  >
                    Give Feedback
                  </button>
                </footer>
              </div>
            </div>
          )}
          {panel === 'feedback-form' && feedbackPromptMeta && (
            <FeedbackForm meta={feedbackPromptMeta} onDone={closeFeedback} />
          )}
          {panel === 'confirm-new-shift' && (
            <div
              className="hra-settings-folder hra-confirm-folder"
              style={{ '--hra-paper': `url('${assetUrl(documentPaperPath)}')` } as React.CSSProperties}
            >
              <div className="hra-settings-clip" aria-hidden="true" />
              <div className="hra-settings-panel hra-confirm-panel">
                <header className="hra-settings-header">
                  <div className="hra-settings-brand">
                    <img src={resolveDocumentSeal('hra')} alt="" draggable={false} />
                    <div>
                      <p className="hra-settings-kicker">Human Recognition Authority</p>
                      <p className="hra-settings-sub">Shift Registry</p>
                    </div>
                  </div>
                </header>
                <h2 id="main-menu-dialog-title" className="hra-settings-title">Begin New Shift?</h2>
                <p className="hra-confirm-copy">
                  You have a shift in progress. Starting a new shift will overwrite your saved progress.
                </p>
                <footer className="hra-confirm-footer">
                  <button
                    type="button"
                    className="hra-back-button"
                    ref={back}
                    onClick={() => dialog.current?.close()}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="hra-confirm-primary"
                    onClick={confirmBeginNewShift}
                  >
                    Begin Shift
                  </button>
                </footer>
              </div>
            </div>
          )}
          {panel === 'settings' && (
              <div
                className="hra-settings-folder"
                style={{ '--hra-paper': `url('${assetUrl(documentPaperPath)}')` } as React.CSSProperties}
              >
                <div className="hra-settings-clip" aria-hidden="true" />
                <div className="hra-settings-panel">
                  <header className="hra-settings-header">
                    <div className="hra-settings-brand">
                      <img src={resolveDocumentSeal('hra')} alt="" draggable={false} />
                      <div>
                        <p className="hra-settings-kicker">Human Recognition Authority</p>
                        <p className="hra-settings-sub">Personnel Interface</p>
                      </div>
                    </div>
                    <div className="hra-settings-stamp" aria-hidden="true">
                      <strong>System Settings</strong>
                      <span>Confidential — Internal Use Only</span>
                    </div>
                  </header>

                  <h2 id="main-menu-dialog-title" className="hra-settings-title">Settings</h2>

                  <section className="hra-settings-section" aria-label="Audio settings">
                    {([
                      {
                        id: 'master',
                        label: 'Master Volume',
                        enabled: !audioSettings.masterMuted,
                        volume: audioSettings.masterVolume,
                        onToggle: () => {
                          const nextMuted = !audioSettings.masterMuted;
                          updateAudioSettings({ masterMuted: nextMuted });
                          if (!nextMuted) void audio.current?.activate();
                        },
                        onVolume: (v: number) => updateAudioSettings({ masterVolume: v }),
                        icon: (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                            <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                            <path d="M18.8 5.8a9 9 0 0 1 0 12.4" />
                          </svg>
                        ),
                      },
                      {
                        id: 'music',
                        label: 'Music',
                        enabled: audioSettings.musicEnabled,
                        volume: audioSettings.musicVolume,
                        onToggle: () => updateAudioSettings({ musicEnabled: !audioSettings.musicEnabled }),
                        onVolume: (v: number) => updateAudioSettings({ musicVolume: v }),
                        icon: (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M9 18V5l11-2v13" />
                            <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
                            <circle cx="17.5" cy="16" r="2.5" fill="currentColor" />
                          </svg>
                        ),
                      },
                      {
                        id: 'ambience',
                        label: 'Background Ambience',
                        enabled: audioSettings.ambienceEnabled,
                        volume: audioSettings.ambienceVolume,
                        onToggle: () => updateAudioSettings({ ambienceEnabled: !audioSettings.ambienceEnabled }),
                        onVolume: (v: number) => updateAudioSettings({ ambienceVolume: v }),
                        icon: (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                            <line x1="3" y1="12" x2="5" y2="12" />
                            <line x1="8" y1="8" x2="8" y2="16" />
                            <line x1="12" y1="4" x2="12" y2="20" />
                            <line x1="16" y1="9" x2="16" y2="15" />
                            <line x1="19" y1="12" x2="21" y2="12" />
                          </svg>
                        ),
                      },
                      {
                        id: 'sfx',
                        label: 'Sound Effects',
                        enabled: audioSettings.sfxEnabled,
                        volume: audioSettings.sfxVolume,
                        onToggle: () => updateAudioSettings({ sfxEnabled: !audioSettings.sfxEnabled }),
                        onVolume: (v: number) => updateAudioSettings({ sfxVolume: v }),
                        icon: (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="3" fill="currentColor" />
                            <line x1="12" y1="2.5" x2="12" y2="5.5" />
                            <line x1="12" y1="18.5" x2="12" y2="21.5" />
                            <line x1="2.5" y1="12" x2="5.5" y2="12" />
                            <line x1="18.5" y1="12" x2="21.5" y2="12" />
                            <line x1="5.2" y1="5.2" x2="7.3" y2="7.3" />
                            <line x1="16.7" y1="16.7" x2="18.8" y2="18.8" />
                            <line x1="18.8" y1="5.2" x2="16.7" y2="7.3" />
                            <line x1="7.3" y1="16.7" x2="5.2" y2="18.8" />
                          </svg>
                        ),
                      },
                    ] as const).map(row => {
                      const pct = Math.round(row.volume * 100);
                      const effectivelyMuted = row.id !== 'master' && audioSettings.masterMuted;
                      const active = row.enabled && !effectivelyMuted;
                      return (
                        <div className="hra-setting-row" key={row.id} data-enabled={active}>
                          <button
                            type="button"
                            className="hra-setting-toggle-label"
                            role="switch"
                            aria-checked={row.enabled}
                            aria-label={`Toggle ${row.label}: ${row.enabled ? 'On' : 'Off'}`}
                            title={row.enabled ? `Mute ${row.label}` : `Unmute ${row.label}`}
                            onClick={row.onToggle}
                          >
                            <span className="hra-setting-icon">{row.icon}</span>
                            <span className="hra-setting-name">{row.label}</span>
                          </button>
                          <input
                            id={`hra-slider-${row.id}`}
                            className="hra-slider"
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={row.volume}
                            aria-label={`${row.label} volume`}
                            style={{ '--fill': `${pct}%` } as React.CSSProperties}
                            onChange={event => row.onVolume(Number(event.target.value))}
                          />
                          <output className="hra-slider-value" htmlFor={`hra-slider-${row.id}`}>
                            {active ? `${pct}%` : 'MUTE'}
                          </output>
                        </div>
                      );
                    })}
                  </section>

                  <hr className="hra-settings-rule" />

                  <section className="hra-settings-section" aria-label="Display settings">
                    <div className="hra-setting-row hra-setting-row-display" data-enabled={motion}>
                      <span className="hra-setting-toggle-label hra-setting-static-label">
                        <span className="hra-setting-icon">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M4 8h3l2-2.5h6L17 8h3a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 4 8z" fill="currentColor" />
                            <circle cx="12" cy="13.2" r="3" fill="#d9c7a1" stroke="#2b251c" strokeWidth="1.2" />
                          </svg>
                        </span>
                        <span className="hra-setting-name">
                          Camera Movement
                        </span>
                      </span>
                      <div className="hra-onoff-group" role="group" aria-label="Camera Movement">
                        <button
                          type="button"
                          className="hra-onoff-btn"
                          aria-pressed={motion}
                          onClick={() => updateDisplaySettings({ cameraMovement: true })}
                        >
                          {motion ? '[ ON ]' : 'ON'}
                        </button>
                        <button
                          type="button"
                          className="hra-onoff-btn"
                          aria-pressed={!motion}
                          onClick={() => updateDisplaySettings({ cameraMovement: false })}
                        >
                          {!motion ? '[ OFF ]' : 'OFF'}
                        </button>
                      </div>
                    </div>
                  </section>

                  <hr className="hra-settings-rule" />

                  <footer className="hra-settings-footer">
                    <button type="button" className="hra-back-button" ref={back} onClick={() => dialog.current?.close()}>
                      <span aria-hidden="true">◄</span> Back
                    </button>
                  </footer>
                </div>
              </div>
          )}
        </dialog>
      </div>
      <div ref={blackout} className="opening-blackout" aria-hidden="true" />
    </main>
  );
}
