import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { GameStoreAdapter, GameViewProjection } from '../contracts';
import { assetUrl, endingTitlePath } from '../scene/assets';
import { getAudioPlaybackContext, isAudioMuted, stopRoomAmbience } from '../scene/audio';
import { playRecording, preloadRecordedAudio, recordingReady } from '../scene/recordedAudio';
import { createEndingAudio } from '../scene/endingAudio';
import { masterStyle, placeInMaster, stageStyle } from '../scene/geometry';
import { DialoguePanel } from './DialoguePanel';
import { InterrogationScene } from './InterrogationScene';
import '../styles/endings.css';

const phoneDialogue = [
  ['Elizabeth', 'When are you coming home?'],
  ['Officer', "I'm about to leave."],
  ['Elizabeth', 'Long day?'],
  ['Officer', 'Nothing out of the ordinary.'],
  ['Elizabeth', 'We should go somewhere this weekend. Fishing, perhaps?'],
  ['Officer', 'You know I hate fishing.'],
  ['Elizabeth', 'I know, darling.'],
] as const;
const phoneChatter = { basePitchHz: 197, pitchVarianceHz: 38, cadenceMs: 66 };
const subtitle = 'Your claim is under review.';
const motionQuery = '(prefers-reduced-motion: reduce)';
const creditGroups = [
  ['Game Director', 'Armaghan'],
  ['Creative Direction · Game Design\nNarrative · Art Direction · Production', 'Armaghan'],
  ['Lead Developer', 'Armaghan'],
  ['Programming & Technical Implementation', 'Hydrogen', 'AI development collaborator'],
  ['Art & Visual Asset Creation', 'Astra\nSol', 'AI creative collaborators'],
  ['The Team', 'Armaghan\nAhmad\nDawood'],
];

type EndingAudio = ReturnType<typeof createEndingAudio>;

function PhoneEnding({ audio, onCut }: { audio: EndingAudio; onCut: () => void }) {
  const [crt, setCrt] = useState(false);
  const [index, setIndex] = useState(-1);
  useEffect(() => {
    const timers = [
      window.setTimeout(() => { setCrt(true); audio.play('crt-startup', 0.9); }, 1500),
      window.setTimeout(() => audio.play('telephone-ring', 0.95), 4400),
      window.setTimeout(() => { audio.play('receiver-pickup'); audio.play('telephone-line', 0.9, true); }, 7400),
      window.setTimeout(() => setIndex(0), 7800),
    ];
    return () => timers.forEach(id => window.clearTimeout(id));
  }, [audio]);

  const line = phoneDialogue[index];
  const final = index === phoneDialogue.length - 1;
  return (
    <main className="scene-viewport" data-ending="normal" data-phase="ending_credits">
      <InterrogationScene door="closed" overlays={<>
        <div className="ending-master" style={masterStyle}>
          {crt && <section className="ending-crt" style={placeInMaster([1326, 252, 150, 106])} aria-label="Shift notification">
            <strong>SHIFT COMPLETE</strong><span>Your service is appreciated.</span><b>Preserving Humanity.</b>
          </section>}
        </div>
        {line && <DialoguePanel key={index} subjectName={line[0]} canAdvance
          dialogue={{ currentLine: { text: line[1], speaker: line[0] === 'Officer' ? 'officer' : 'elizabeth' },
            isFinalLine: final, chatterProfile: phoneChatter }}
          autoFinishMs={final ? 1150 : undefined}
          onAdvance={final ? onCut : () => setIndex(index + 1)} />}
      </>} />
    </main>
  );
}

function InterruptedLine({ text, onSlam, onCut }: { text: string; onSlam: () => void; onCut: () => void }) {
  const firstPause = text.indexOf('...') + 3;
  const impactAt = text.indexOf('...', firstPause) + 3;
  const [revealed, setRevealed] = useState(0);
  const skipped = useRef(false);
  const slam = useRef(false);
  const callbacks = useRef({ onSlam, onCut });
  callbacks.current = { onSlam, onCut };
  useLayoutEffect(() => {
    if (revealed === impactAt && !slam.current) {
      slam.current = true;
      callbacks.current.onSlam();
    }
    const complete = revealed >= text.length;
    const delay = complete ? 240 : revealed === impactAt ? skipped.current ? 750 : 450
      : revealed === firstPause ? 34 * 17 : 34;
    const timer = window.setTimeout(() => {
      if (complete) callbacks.current.onCut();
      else setRevealed(count => count + 1);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [firstPause, impactAt, revealed, text.length]);

  const reveal = () => {
    if (revealed >= impactAt) return;
    skipped.current = true;
    setRevealed(impactAt);
  };
  const line = <>
    <span className="screening-speaker" aria-hidden="true">Officer</span>
    <span className="dialogue-copy" aria-hidden="true">
      <span className="dialogue-reveal">{text.slice(0, revealed)}</span>
      <span className="dialogue-spacer">{text.slice(revealed)}</span>
    </span>
  </>;
  return <section className="screening-panel" aria-label="Dialogue">
    {revealed < impactAt
      ? <button type="button" className="dialogue-line" aria-label="Reveal line through the interruption" autoFocus onClick={reveal}>
        {line}<span className="dialogue-action" aria-hidden="true">Reveal line</span>
      </button>
      : <div className="dialogue-line">{line}<span className="dialogue-action" /></div>}
    <span className="screening-sr" aria-live="polite">{revealed < impactAt ? '' : `Officer. ${text.slice(0, revealed)}`}</span>
  </section>;
}

function HiddenEnding({ view, audio, advance, onCut }: {
  view: GameViewProjection; audio: EndingAudio; advance: () => void; onCut: () => void;
}) {
  const [slam, setSlam] = useState(false);
  const veil = useRef<HTMLDivElement>(null);
  const dialogue = view.dialogue;
  const intensity = slam ? 3 : Math.min(2, dialogue?.lineIndex ?? 0);
  const heartbeat = intensity > 0;
  const intensityRef = useRef(intensity);
  intensityRef.current = intensity;
  useLayoutEffect(() => {
    if (!heartbeat) return;
    let timer = 0;
    let pulse: Animation | undefined;
    const beat = () => {
      const level = intensityRef.current;
      const base = [0, 0.24, 0.42, 0.72][level];
      audio.play('heartbeat', [0, 0.45, 0.68, 0.9][level]);
      if (!matchMedia(motionQuery).matches) pulse = veil.current?.animate?.([
        { opacity: base }, { opacity: base + 0.12, offset: 0.13 }, { opacity: base, offset: 0.45 },
        { opacity: base + 0.07, offset: 0.58 }, { opacity: base },
      ], { duration: 410, easing: 'ease-out' });
      timer = window.setTimeout(beat, 60000 / [1, 71, 94, 118][level]);
    };
    timer = window.setTimeout(beat, 0);
    return () => { window.clearTimeout(timer); pulse?.cancel(); };
  }, [audio, heartbeat]);
  return (
    <main className="scene-viewport ending-hidden" data-ending="hidden" data-slam={slam}>
      <InterrogationScene door={view.presentation.doorState}
        subject={{ id: 'hayes', pose: view.presentation.characterState ?? 'neutral',
          label: 'Hayes', blink: !slam, deskSlam: slam }}
        overlays={<>
          <div ref={veil} className="ending-tension" style={{ opacity: [0, 0.24, 0.42, 0.72][intensity] }} />
          {dialogue && (dialogue.isFinalLine
            ? <InterruptedLine text={dialogue.currentLine.text} onSlam={() => { audio.play('desk-slam'); setSlam(true); }} onCut={onCut} />
            : <DialoguePanel key={dialogue.currentLine.lineId} dialogue={dialogue} subjectId="hayes" subjectName="Hayes"
              canAdvance={view.availableInteractions.canAdvanceDialogue} onAdvance={advance} />)}
        </>} />
    </main>
  );
}

function Credits({ reduced, onDone, skipLabel }: { reduced: boolean; onDone: () => void; skipLabel?: string }) {
  const roll = useRef<HTMLDivElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useLayoutEffect(() => {
    if (reduced) return;
    const element = roll.current!;
    const animation = element.animate?.([
      { transform: 'translateY(100cqh)' }, { transform: `translateY(-${element.scrollHeight + 20}px)` },
    ], { duration: 35000, easing: 'linear', fill: 'both' });
    if (!animation) element.dataset.static = 'true';
    const timer = animation ? window.setTimeout(() => doneRef.current(), 35000) : undefined;
    return () => { window.clearTimeout(timer); animation?.cancel(); };
  }, [reduced]);
  return <section className="ending-credits ending-card" aria-label="Credits">
    <div ref={roll} className="ending-credit-roll" data-static={reduced}
      role="region" aria-label="Credit roll" tabIndex={reduced ? 0 : undefined}>
      {creditGroups.map(([role, name, note]) => <div className="ending-credit" key={role}>
        <h2>{role}</h2><p>{name}</p>{note && <small>{note}</small>}
      </div>)}
    </div>
    <button className="ending-skip" type="button" autoFocus onClick={onDone}>
      {skipLabel ?? (reduced ? 'Continue to report ›' : 'Skip Credits ›')}
    </button>
  </section>;
}

export function StandaloneCredits({ onDone }: { onDone: () => void }) {
  const [reduced] = useState(() => matchMedia(motionQuery).matches);
  const finishedRef = useRef(false);
  const musicSourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    let active = true;
    preloadRecordedAudio();
    const startMusic = async () => {
      if (isAudioMuted()) return;
      const audio = getAudioPlaybackContext();
      if (!audio) return;
      await recordingReady('theme');
      if (!active || isAudioMuted() || musicSourceRef.current) return;
      const playback = playRecording(audio.ctx, audio.music, 'theme', { level: 0, loop: true });
      if (!playback) return;
      musicSourceRef.current = playback.source;
      playback.gain.gain.linearRampToValueAtTime(0.32, audio.ctx.currentTime + 1.0);
    };
    void startMusic();
    return () => {
      active = false;
      try { musicSourceRef.current?.stop(); } catch { /* already stopped */ }
      musicSourceRef.current = null;
    };
  }, []);

  const handleDone = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try { musicSourceRef.current?.stop(); } catch { /* already stopped */ }
    musicSourceRef.current = null;
    onDone();
  };

  return (
    <main className="ending-viewport">
      <div className="ending-stage" style={stageStyle}>
        <Credits reduced={reduced} onDone={handleDone} skipLabel="Back to Main Menu ›" />
      </div>
    </main>
  );
}

export function EndingSequence({ store, view, onReturn }: {
  store: GameStoreAdapter; view: GameViewProjection; onReturn: () => void;
}) {
  const [screen, setScreen] = useState<'room' | 'title' | 'credits' | 'report'>(() =>
    view.phase === 'shift_complete' ? 'report' : 'room');
  const [revealed, setRevealed] = useState(0);
  const [fading, setFading] = useState(false);
  const [reduced] = useState(() => matchMedia(motionQuery).matches);
  const [audio] = useState(createEndingAudio);
  const music = useRef<ReturnType<EndingAudio['play']>>();
  const cutting = useRef(false);
  const complete = useRef(false);
  const returned = useRef(false);
  const { sessionId, dialogue, presentation } = view;

  useEffect(() => () => audio.stop(), [audio]);
  const advance = () => {
    if (!dialogue) return;
    return store.dispatch({ type: 'advance_dialogue', sessionId, playbackInstanceId: dialogue.playbackInstanceId,
      expectedLineId: dialogue.currentLine.lineId });
  };

  function cut() {
    if (cutting.current || store.getView().sessionId !== sessionId) return;
    if (view.phase === 'hidden_ending_dialogue' && !advance()?.accepted) return;
    const finale = store.getView().presentation.pendingTransition;
    if (finale?.kind === 'hidden_finale_complete') {
      const result = store.dispatch({ type: 'acknowledge_transition', kind: finale.kind, sessionId, transitionId: finale.transitionId });
      if (!result.accepted) return;
    }
    cutting.current = true;
    stopRoomAmbience();
    audio.stop();
    audio.play('title-impact');
    setScreen('title');
  }
  const cutRef = useRef(cut);
  cutRef.current = cut;
  // The existing dev jump can enter at the finale acknowledgment.
  useEffect(() => {
    if (screen === 'room' && (view.phase === 'hidden_ending_finale'
      || (view.phase === 'ending_credits' && presentation.endingRoute === 'project_continuity'))) cutRef.current();
  }, [presentation.endingRoute, screen, view.phase]);

  useEffect(() => {
    if (screen !== 'title') return;
    const timers = [
      window.setTimeout(() => {
        music.current = audio.play('ending-theme', 0, true);
        music.current?.(0.65, 5.2);
      }, 850),
      window.setTimeout(() => setFading(true), 3000),
      window.setTimeout(() => setScreen('credits'), 3600),
      ...Array.from({ length: subtitle.length }, (_, i) =>
        window.setTimeout(() => setRevealed(i + 1), 500 + i * 45)),
    ];
    return () => timers.forEach(id => window.clearTimeout(id));
  }, [audio, screen]);

  function finishCredits() {
    const cue = presentation.pendingTransition;
    if (complete.current || cue?.kind !== 'credits_complete') return;
    const result = store.dispatch({ type: 'acknowledge_transition', sessionId, kind: cue.kind, transitionId: cue.transitionId });
    if (!result.accepted) return;
    complete.current = true;
    music.current?.(0.37, 0.55);
    setScreen('report');
  }

  if (screen === 'room') {
    if (presentation.endingRoute === 'normal_shift_complete') {
      return <PhoneEnding audio={audio} onCut={cut} />;
    }
    return <HiddenEnding view={view} audio={audio} advance={advance} onCut={cut} />;
  }

  const report = view.verdict.postShiftReport;
  return <main className="ending-viewport">
    <div className="ending-stage" style={stageStyle}>
      {screen === 'title' && <section className="ending-card ending-title" data-fading={fading} aria-label="I am real">
        <div className="ending-title-lockup">
          <img src={assetUrl(endingTitlePath)} alt="I AM REAL!" />
          <p aria-label={subtitle}>{reduced ? subtitle : subtitle.slice(0, revealed)}{!reduced && revealed > 0 && revealed < subtitle.length ? '_' : ''}</p>
        </div>
      </section>}
      {screen === 'credits' && <Credits reduced={reduced} onDone={finishCredits} />}
      {screen === 'report' && report && <section className="ending-card ending-report" aria-label="Aggregate performance report">
        <div className="ending-report-panel">
          <h1>Performance Report</h1>
          <strong>{report.totalCompletedVerdicts ? Number((100 * report.totalCorrectVerdicts / report.totalCompletedVerdicts).toFixed(1)) : 0}%</strong>
          <p>Classification Accuracy</p>
          <dl>
            <div><dt>Total subjects processed</dt><dd>{report.totalCompletedVerdicts}</dd></div>
            <div><dt>Correct classifications</dt><dd>{report.totalCorrectVerdicts}</dd></div>
            <div><dt>Incorrect classifications</dt><dd>{report.totalCompletedVerdicts - report.totalCorrectVerdicts}</dd></div>
          </dl>
          <button type="button" autoFocus onClick={() => {
            if (returned.current) return;
            returned.current = true;
            audio.stop();
            onReturn();
          }}>Return to Main Menu</button>
        </div>
      </section>}
    </div>
  </main>;
}
