import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ActiveDialogueProjection, InquiryBalanceProjection, QuestionCategory, QuestionOptionView } from '../contracts';
import { splitText } from '../scene/pagination';

const categories = { identity: 'Identity', memory: 'Memory', history: 'History' } as const;
export type QuestionMenu = 'categories' | QuestionCategory;

export function DialoguePanel({ dialogue, subjectName, canAdvance, onAdvance }: {
  dialogue: ActiveDialogueProjection;
  subjectName: string;
  canAdvance: boolean;
  onAdvance: () => void;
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

  useEffect(() => {
    if (complete) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSkipped(true);
      return;
    }
    const startedAt = performance.now() + (page === 0 ? pauseMs : 0);
    let frame: number;
    function tick(now: number) {
      const count = Math.min(text.length, Math.max(0, Math.floor((now - startedAt) / 24)));
      setRevealed(count);
      if (count < text.length) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [complete, page, pauseMs, text]);

  function activate() {
    if (!complete) setSkipped(true);
    else if (!lastPage) {
      setPage(page + 1);
      setRevealed(0);
      setSkipped(false);
    }
    else if (canAdvance) onAdvance();
  }

  const name = speaker === 'officer' ? 'Officer' : subjectName;
  return (
    <section className="screening-panel" aria-label="Dialogue">
      <button type="button" className="dialogue-line" autoFocus onClick={activate}
        disabled={complete && lastPage && !canAdvance} data-complete={complete}
        aria-label={complete ? isFinalLine && lastPage ? 'Finish dialogue' : 'Continue dialogue' : 'Reveal full line'}>
        <span className="screening-speaker" aria-hidden="true">{name}</span>
        <span className="dialogue-copy" aria-hidden="true">
          <span className="dialogue-reveal">{complete ? text : text.slice(0, revealed)}</span>
          {!complete && <span className="dialogue-spacer">{text.slice(revealed)}</span>}
        </span>
        <span className="dialogue-action" aria-hidden="true">
          {complete ? isFinalLine && lastPage ? 'Finish' : 'Continue ›' : 'Reveal line'}
        </span>
      </button>
      <span className="screening-sr" aria-live="polite">{name}. {text}</span>
    </section>
  );
}

export function InquiryCount({ balance }: { balance: InquiryBalanceProjection }) {
  return <span className="inquiry-count" aria-live="polite">{balance.remaining} / {balance.max} inquiries remaining</span>;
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
          <button type="button" disabled={!canAsk || !option.canAskNow} onClick={() => onAsk(option)}>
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
