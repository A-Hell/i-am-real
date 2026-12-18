import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ActiveDialogueProjection, InquiryBalanceProjection, QuestionCategory, QuestionOptionView, SubjectId } from '../contracts';
import { playChatterBlip } from '../scene/audio';
import { splitText } from '../scene/pagination';

const categories = { identity: 'Identity', memory: 'Memory', history: 'History' } as const;
export type QuestionMenu = 'categories' | QuestionCategory;

export function DialoguePanel({ dialogue, subjectId, subjectName, canAdvance, onAdvance, autoFinishMs }: {
  dialogue: Pick<ActiveDialogueProjection, 'isFinalLine' | 'chatterProfile'> & {
    currentLine: Pick<ActiveDialogueProjection['currentLine'], 'text' | 'pauseMs'> & {
      speaker: ActiveDialogueProjection['currentLine']['speaker'] | 'elizabeth';
    };
  };
  subjectId?: SubjectId | null;
  subjectName: string;
  canAdvance: boolean;
  onAdvance: () => void;
  autoFinishMs?: number;
}) {
  const { currentLine, isFinalLine } = dialogue;
  const { speaker, pauseMs = 0 } = currentLine;
  const pages = splitText(currentLine.text, 220);
  const [page, setPage] = useState(0);
  const text = pages[page];
  const lastPage = page === pages.length - 1;
  const [revealed, setRevealed] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const complete = skipped || revealed >= text.length;
  const lastChatterAtRef = useRef(0);
  const waitingForCut = autoFinishMs !== undefined && complete && lastPage;
  const finishRef = useRef(onAdvance);
  finishRef.current = onAdvance;
  useEffect(() => {
    if (!waitingForCut) return;
    const timer = window.setTimeout(() => finishRef.current(), autoFinishMs);
    return () => window.clearTimeout(timer);
  }, [autoFinishMs, waitingForCut]);

  useEffect(() => {
    if (complete) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSkipped(true);
      return;
    }
    const startedAt = performance.now() + (page === 0 ? pauseMs : 0);
    const chatter = speaker !== 'officer' ? dialogue.chatterProfile : null;
    const cadence = chatter ? Math.max(45, chatter.cadenceMs) : 60;
    let frame: number;
    function tick(now: number) {
      const count = Math.min(text.length, Math.max(0, Math.floor((now - startedAt) / 24)));
      setRevealed(prev => {
        if (chatter && count > prev && count > 0) {
          const ch = text[count - 1];
          if (ch && /\S/.test(ch) && now - lastChatterAtRef.current >= cadence) {
            lastChatterAtRef.current = now;
            playChatterBlip(chatter, subjectId);
          }
        }
        return count;
      });
      if (count < text.length) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [complete, dialogue.chatterProfile, page, pauseMs, speaker, subjectId, text]);

  function activate() {
    if (!complete) setSkipped(true);
    else if (!lastPage) {
      setPage(page + 1);
      setRevealed(0);
      setSkipped(false);
    }
    else if (canAdvance && !waitingForCut) onAdvance();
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
      event.preventDefault();
      activateRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const name = speaker === 'officer' ? 'Officer' : subjectName;
  return (
    <section className="screening-panel" aria-label="Dialogue">
      <button type="button" className="dialogue-line" autoFocus onClick={activate}
        disabled={complete && lastPage && (!canAdvance || waitingForCut)} data-complete={complete} data-hold={waitingForCut}
        aria-label={waitingForCut ? 'Dialogue' : complete ? isFinalLine && lastPage ? 'Finish dialogue' : 'Continue dialogue' : 'Reveal full line'}>
        <span className="screening-speaker" aria-hidden="true">{name}</span>
        <span className="dialogue-copy" aria-hidden="true">
          <span className="dialogue-reveal">{complete ? text : text.slice(0, revealed)}</span>
          {!complete && <span className="dialogue-spacer">{text.slice(revealed)}</span>}
        </span>
        <span className="dialogue-action" aria-hidden="true">
          {waitingForCut ? '' : complete ? isFinalLine && lastPage ? 'Finish' : 'Continue ›' : 'Reveal line'}
        </span>
      </button>
      <span className="screening-sr" aria-live="polite">{name}. {text}</span>
    </section>
  );
}

export function InquiryCount({ balance }: { balance: InquiryBalanceProjection }) {
  return <span className="inquiry-count" aria-live="polite">{balance.remaining} / {balance.max} questions left</span>;
}

export function QuestionOptions({ questions, canAsk, onAsk }: {
  questions: readonly QuestionOptionView[];
  canAsk: boolean;
  onAsk: (option: QuestionOptionView) => void;
}) {
  return (
    <ul className="question-options">
      {questions.map(option => (
        <li key={option.questionId}>
          <button type="button" data-answered={option.isAnswered} disabled={!canAsk || !option.canAskNow} onClick={() => onAsk(option)}>
            <span>{option.promptText}</span>
            {option.isAnswered && <small>Replay</small>}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function QuestionPanel({ menu, questions, balance, canAsk, onAsk, onSelect, onClose }: {
  menu: QuestionMenu;
  questions: readonly QuestionOptionView[];
  balance: InquiryBalanceProjection;
  canAsk: boolean;
  onAsk: (option: QuestionOptionView) => void;
  onSelect: (menu: QuestionMenu) => void;
  onClose: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [menu]);
  return (
    <section className="screening-panel question-panel" aria-label="Screening questions"
      onKeyDown={event => {
        if (event.key === 'Escape') onClose();
      }}>
      <header className="question-header">
        <h2 ref={heading} tabIndex={-1}>{menu === 'categories' ? 'Screening questions' : categories[menu]}</h2>
        <InquiryCount balance={balance} />
      </header>
      {menu === 'categories' ? (
        <div className="question-categories">
          {(Object.keys(categories) as QuestionCategory[]).map(category => (
            <button type="button" key={category} onClick={() => onSelect(category)}>{categories[category]}</button>
          ))}
        </div>
      ) : <QuestionOptions questions={questions.filter(option => option.category === menu)} canAsk={canAsk} onAsk={onAsk} />}
      <footer className="question-footer">
        {menu !== 'categories' && <button type="button" onClick={() => onSelect('categories')}>‹ Back</button>}
        <button type="button" className="question-close" aria-label="Close questions" onClick={onClose}>×</button>
      </footer>
    </section>
  );
}
