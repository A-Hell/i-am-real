import { useEffect, useRef, useState } from 'react';
import { STAGE_COORDINATES } from '../contracts';
import { documentSlot, type MasterRect } from '../scene/assets';
import { playTutorialChatterBlip } from '../scene/audio';
import { getDeskPlacement } from '../scene/deskPerspective';
import { masterStyle, placeInMaster } from '../scene/geometry';
import '../styles/tutorial.css';

export type TutorialStep =
  | 'call'
  | 'subject'
  | 'questions'
  | 'notebook'
  | 'documents_pin'
  | 'pin_compare'
  | 'stamps'
  | 'handbook';

const { masterArtWidth, masterArtHeight } = STAGE_COORDINATES;

const DOCUMENT_RECT: MasterRect = [
  documentSlot[0] * masterArtWidth,
  documentSlot[1] * masterArtHeight,
  documentSlot[2] * masterArtWidth,
  documentSlot[3] * masterArtHeight,
];

// Tight frame around Mara's seated head, shoulders, and torso above the desk.
const SUBJECT_RECT: MasterRect = [644, 134, 384, 434];
const QUESTION_PANEL_RECT: MasterRect = [416, 636, 840, 268];
const PIN_STACK_RECT: MasterRect = [586, 764, 336, 130];

function padRect([x, y, w, h]: MasterRect, pad = 10): MasterRect {
  return [
    Math.max(0, x - pad),
    Math.max(0, y - pad),
    Math.min(masterArtWidth, w + pad * 2),
    Math.min(masterArtHeight, h + pad * 2),
  ];
}

function unionRect(a: MasterRect, b: MasterRect): MasterRect {
  const left = Math.min(a[0], b[0]);
  const top = Math.min(a[1], b[1]);
  const right = Math.max(a[0] + a[2], b[0] + b[2]);
  const bottom = Math.max(a[1] + a[3], b[1] + b[3]);
  return [left, top, right - left, bottom - top];
}

interface HighlightTarget {
  rect: MasterRect;
  tag: string;
  tagPosition?: 'top' | 'bottom';
}

interface StepConfig {
  speaker: string;
  text: string;
  panelPosition: 'top' | 'bottom';
  interactive: boolean;
  actionLabel?: string;
  hintLabel?: string;
  targets: readonly HighlightTarget[];
}

const CALL_RECT = padRect(getDeskPlacement('call-idle').rect, 10);
const HANDBOOK_RECT = padRect(getDeskPlacement('handbook-closed').rect, 10);
const NOTEBOOK_RECT = padRect(getDeskPlacement('notebook-closed').rect, 10);
const STAMPS_RECT = padRect(
  unionRect(getDeskPlacement('stamp-green').rect, getDeskPlacement('stamp-red').rect),
  10,
);

const STEP_CONFIGS: Readonly<Record<TutorialStep, StepConfig>> = {
  call: {
    speaker: 'HRA Terminal',
    text: 'Press the red CALL button to bring in your first subject.',
    panelPosition: 'top',
    interactive: true,
    hintLabel: 'Press CALL',
    targets: [{ rect: CALL_RECT, tag: 'CALL BUTTON', tagPosition: 'top' }],
  },
  subject: {
    speaker: 'HRA Terminal',
    text: 'Click the subject to begin the interview.',
    panelPosition: 'bottom',
    interactive: true,
    hintLabel: 'Click Subject',
    targets: [{ rect: SUBJECT_RECT, tag: 'SUBJECT', tagPosition: 'top' }],
  },
  questions: {
    speaker: 'HRA Terminal',
    text: 'Click the subject anytime to ask questions. You get 5 new questions per subject. Replaying an answered question is free.',
    panelPosition: 'top',
    interactive: false,
    actionLabel: 'Continue ›',
    targets: [{ rect: QUESTION_PANEL_RECT, tag: 'QUESTIONS', tagPosition: 'top' }],
  },
  notebook: {
    speaker: 'HRA Terminal',
    text: 'Open Officer Notes on the desk. Every answer you hear is saved under Testimony, and your personal notes are under Journal.',
    panelPosition: 'top',
    interactive: true,
    hintLabel: 'Open Officer Notes',
    targets: [{ rect: NOTEBOOK_RECT, tag: 'OFFICER NOTES', tagPosition: 'top' }],
  },
  documents_pin: {
    speaker: 'HRA Terminal',
    text: 'Now open the Case Files. Click two pieces of information to pin them as clues — try Full Name on page 1 and Name on page 3.',
    panelPosition: 'top',
    interactive: true,
    hintLabel: 'Open Case Files & Pin 2 Clues',
    targets: [{ rect: padRect(DOCUMENT_RECT, 8), tag: 'CASE FILES', tagPosition: 'top' }],
  },
  pin_compare: {
    speaker: 'HRA Terminal',
    text: 'Your pinned clues sit here on the desk — you can also open them from the pinned button inside files or notes. Click the stack and press Enquire.',
    panelPosition: 'top',
    interactive: true,
    hintLabel: 'Open Pinned Stack & Enquire',
    targets: [{ rect: padRect(PIN_STACK_RECT, 8), tag: 'PINNED CLUES', tagPosition: 'top' }],
  },
  stamps: {
    speaker: 'HRA Terminal',
    text: 'When you are ready to decide, pick the green APPROVE stamp or red TERMINATE stamp and apply it to the first page of their file.',
    panelPosition: 'top',
    interactive: false,
    actionLabel: 'Continue ›',
    targets: [{ rect: STAMPS_RECT, tag: 'VERDICT STAMPS', tagPosition: 'top' }],
  },
  handbook: {
    speaker: 'HRA Terminal',
    text: 'Everything you need to know is inside the Officer Handbook. You can open it anytime from the desk.',
    panelPosition: 'top',
    interactive: false,
    actionLabel: 'Finish',
    targets: [{ rect: HANDBOOK_RECT, tag: 'OFFICER HANDBOOK', tagPosition: 'top' }],
  },
};

export const TUTORIAL_SEQUENCE: readonly TutorialStep[] = [
  'questions',
  'notebook',
  'documents_pin',
  'pin_compare',
  'stamps',
  'handbook',
];

export function OnboardingTutorial({
  step,
  onContinue,
  onSkip,
}: {
  step: TutorialStep;
  onContinue: () => void;
  onSkip: () => void;
}) {
  const config = STEP_CONFIGS[step];
  const text = config.text;
  const [revealed, setRevealed] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const complete = skipped || revealed >= text.length;
  const lastChatterAtRef = useRef(0);

  useEffect(() => {
    setRevealed(0);
    setSkipped(false);
    lastChatterAtRef.current = 0;
  }, [step]);

  useEffect(() => {
    if (complete) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSkipped(true);
      return;
    }
    const startedAt = performance.now();
    const cadence = 52;
    let frame = 0;
    function tick(now: number) {
      const count = Math.min(text.length, Math.max(0, Math.floor((now - startedAt) / 24)));
      setRevealed(prev => {
        if (count > prev && count > 0) {
          const ch = text[count - 1];
          if (ch && /\S/.test(ch) && now - lastChatterAtRef.current >= cadence) {
            lastChatterAtRef.current = now;
            playTutorialChatterBlip();
          }
        }
        return count;
      });
      if (count < text.length) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [complete, step, text]);

  function activate() {
    if (!complete) {
      setSkipped(true);
      return;
    }
    if (!config.interactive) {
      onContinue();
    }
  }

  const activateRef = useRef(activate);
  activateRef.current = activate;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key !== ' ' && event.key !== 'Enter') return;
      const target = event.target;
      if (target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
      if (document.querySelector('dialog[open]')) return;
      if (config.interactive && complete) return;
      event.preventDefault();
      activateRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [complete, config.interactive, step]);

  const stepNumber = TUTORIAL_SEQUENCE.indexOf(step);
  const progressLabel = stepNumber >= 0
    ? `${stepNumber + 1} / ${TUTORIAL_SEQUENCE.length}`
    : undefined;

  return (
    <div
      className="tutorial-overlay"
      data-step={step}
      data-interactive={config.interactive}
      role="region"
      aria-label="Onboarding tutorial"
    >
      <div className="tutorial-master" style={masterStyle} aria-hidden="true">
        <svg
          className="tutorial-scrim"
          viewBox={`0 0 ${masterArtWidth} ${masterArtHeight}`}
          preserveAspectRatio="none"
        >
          <defs>
            <mask id={`tutorial-cutout-${step}`}>
              <rect x="0" y="0" width={masterArtWidth} height={masterArtHeight} fill="white" />
              {config.targets.map((target, index) => (
                <rect
                  key={index}
                  x={target.rect[0]}
                  y={target.rect[1]}
                  width={target.rect[2]}
                  height={target.rect[3]}
                  rx="2"
                  ry="2"
                  fill="black"
                />
              ))}
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width={masterArtWidth}
            height={masterArtHeight}
            fill="rgba(10, 8, 6, 0.64)"
            mask={`url(#tutorial-cutout-${step})`}
          />
        </svg>

        {config.targets.map((target, index) => (
          <div
            key={`${step}-${index}`}
            className="tutorial-highlight"
            style={placeInMaster(target.rect)}
          >
            <span
              className="tutorial-tag"
              data-position={target.tagPosition ?? 'top'}
            >
              {target.tag}
            </span>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="tutorial-skip"
        onClick={onSkip}
      >
        Skip Tutorial
      </button>

      <section
        className="screening-panel tutorial-panel"
        data-position={config.panelPosition}
        aria-label="Tutorial dialogue"
      >
        <button
          type="button"
          className="dialogue-line tutorial-line"
          autoFocus={!config.interactive}
          data-complete={complete}
          data-interactive-wait={config.interactive && complete}
          onClick={activate}
          aria-label={
            !complete
              ? 'Reveal full line'
              : config.interactive
                ? (config.hintLabel ?? 'Follow instruction')
                : (config.actionLabel ?? 'Continue')
          }
        >
          <span className="screening-speaker" aria-hidden="true">
            <span>{config.speaker}</span>
            {progressLabel && <span className="tutorial-progress">{progressLabel}</span>}
          </span>
          <span className="dialogue-copy" aria-hidden="true">
            <span className="dialogue-reveal">{complete ? text : text.slice(0, revealed)}</span>
            {!complete && <span className="dialogue-spacer">{text.slice(revealed)}</span>}
          </span>
          <span className="dialogue-action" aria-hidden="true">
            {!complete
              ? 'Reveal line'
              : config.interactive
                ? (config.hintLabel ?? 'Follow instruction')
                : (config.actionLabel ?? 'Continue ›')}
          </span>
        </button>
        <span className="screening-sr" aria-live="polite">{config.speaker}. {text}</span>
      </section>
    </div>
  );
}

export function TutorialInlinePrompt({
  text,
  onSkip,
}: {
  text: string;
  onSkip: () => void;
}) {
  return (
    <div className="tutorial-inline-bar" role="status" aria-live="polite">
      <span className="tutorial-inline-kicker">HRA Terminal</span>
      <span className="tutorial-inline-copy">{text}</span>
      <button type="button" className="tutorial-inline-skip" onClick={onSkip}>
        Skip
      </button>
    </div>
  );
}
