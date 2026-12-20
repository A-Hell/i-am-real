import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  createEmptyAnswersV2,
  EXPERIENCE_RATING_FIELDS,
  GAME_RELEASE_VERSION,
  GAMEPLAY_CHOICE_FIELDS,
  hasAnyFeedbackAnswer,
  MAX_WRITTEN_TEXT_LENGTH,
  WRITTEN_FEEDBACK_FIELDS,
  type ExperienceRatingKey,
  type FeedbackChoiceAnswersV2,
  type FeedbackRatingAnswersV2,
  type FeedbackShiftContext,
  type GameplayChoiceKey,
  type WrittenFeedbackKey,
} from '../feedback/schema';
import {
  DEFAULT_FEEDBACK_ENDPOINT,
  generateSubmissionUuid,
  submitFeedbackToServer,
} from '../feedback/clientSubmission';
import { assetUrl, documentPaperPath, resolveDocumentSeal } from '../scene/assets';
import { playPageTurnSound } from '../scene/audio';

export type FeedbackContextMeta = FeedbackShiftContext;

const SHEETS = [
  { id: 0, short: '1. Experience', title: 'Sheet 1 — Experience' },
  { id: 1, short: '2. Gameplay', title: 'Sheet 2 — Gameplay and Narrative' },
  { id: 2, short: '3. Written', title: 'Sheet 3 — Written Feedback' },
] as const;

const INITIAL_WRITTEN_INPUTS: Record<WrittenFeedbackKey, string> = {
  stood_out_most: '',
  change_or_improve: '',
  bugs_or_technical: '',
};

export function FeedbackForm({
  meta,
  onDone,
}: {
  meta: FeedbackContextMeta;
  onDone: () => void;
}) {
  const [sheet, setSheet] = useState<0 | 1 | 2>(0);
  const [ratings, setRatings] = useState<FeedbackRatingAnswersV2>(() => createEmptyAnswersV2().ratings);
  const [choices, setChoices] = useState<FeedbackChoiceAnswersV2>(() => createEmptyAnswersV2().choices);
  const [written, setWritten] = useState<Record<WrittenFeedbackKey, string>>(INITIAL_WRITTEN_INPUTS);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'submitted' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const submissionIdRef = useRef<string>(generateSubmissionUuid());
  const lastSubmittedSignatureRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const currentAnswers = {
    ratings,
    choices,
    written: {
      stood_out_most: written.stood_out_most.trim() || null,
      change_or_improve: written.change_or_improve.trim() || null,
      bugs_or_technical: written.bugs_or_technical.trim() || null,
    },
  };

  const hasAnyInput = hasAnyFeedbackAnswer(currentAnswers);

  function goToSheet(next: 0 | 1 | 2) {
    if (next === sheet || status === 'submitting') return;
    playPageTurnSound();
    setSheet(next);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }

  function handleRadioGroupKeyDown<T>(
    event: KeyboardEvent<HTMLButtonElement>,
    values: readonly T[],
    current: T | null,
    onSelect: (value: T) => void,
  ) {
    if (
      event.key !== 'ArrowRight' &&
      event.key !== 'ArrowLeft' &&
      event.key !== 'ArrowDown' &&
      event.key !== 'ArrowUp'
    ) {
      return;
    }
    event.preventDefault();
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
    const currentIndex = current === null ? -1 : values.indexOf(current);
    const nextIndex =
      currentIndex === -1
        ? step > 0
          ? 0
          : values.length - 1
        : (currentIndex + step + values.length) % values.length;
    onSelect(values[nextIndex]);
    const group = event.currentTarget.parentElement;
    const buttons = group?.querySelectorAll<HTMLButtonElement>('button[role="radio"]');
    buttons?.[nextIndex]?.focus();
  }

  function updateRating(key: ExperienceRatingKey, value: number) {
    setRatings((prev) => ({
      ...prev,
      [key]: prev[key] === value ? null : value,
    }));
  }

  function updateChoice(key: GameplayChoiceKey, value: string) {
    setChoices((prev) => ({
      ...prev,
      [key]: prev[key] === value ? null : value,
    }) as FeedbackChoiceAnswersV2);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!hasAnyInput || status === 'submitting' || status === 'submitted') return;

    const payloadSignature = JSON.stringify({ answers: currentAnswers, context: meta });
    if (
      lastSubmittedSignatureRef.current !== null &&
      lastSubmittedSignatureRef.current !== payloadSignature
    ) {
      // Player modified answers after a previous failed attempt — issue a fresh UUID
      // while identical retries preserve the exact same UUID for server deduplication.
      submissionIdRef.current = generateSubmissionUuid();
    }
    lastSubmittedSignatureRef.current = payloadSignature;

    setStatus('submitting');
    setErrorMessage(null);

    const configuredEndpoint = (import.meta.env.VITE_FEEDBACK_ENDPOINT as string | undefined)?.trim();
    const configuredVersion = (import.meta.env.VITE_GAME_VERSION as string | undefined)?.trim();

    const result = await submitFeedbackToServer({
      submissionId: submissionIdRef.current,
      answers: currentAnswers,
      context: meta,
      endpoint: configuredEndpoint || DEFAULT_FEEDBACK_ENDPOINT,
      gameVersion: configuredVersion || GAME_RELEASE_VERSION,
      storage: typeof window !== 'undefined' ? window.localStorage : null,
    });

    if (!result.ok) {
      setStatus('error');
      setErrorMessage(result.message);
      return;
    }

    setStatus('submitted');
    window.setTimeout(onDone, 1500);
  }

  return (
    <section className="ending-card ending-feedback" aria-label="Post-game player feedback">
      <div
        className="ending-feedback-sheet"
        style={{ '--report-paper': `url('${assetUrl(documentPaperPath)}')` } as React.CSSProperties}
      >
        <form className="ending-feedback-panel" onSubmit={handleSubmit}>
          <header className="ending-feedback-header">
            <div className="ending-report-brand">
              <img src={resolveDocumentSeal('hra')} alt="" draggable={false} />
              <div>
                <p className="ending-report-kicker">Human Recognition Authority</p>
                <p className="ending-report-sub">Post-Shift Debrief · Form HRA-FB02</p>
              </div>
            </div>
            {status !== 'submitted' && (
              <nav className="ending-feedback-tabs" aria-label="Feedback sheets">
                {SHEETS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className="ending-feedback-tab"
                    aria-current={sheet === tab.id ? 'step' : undefined}
                    onClick={() => goToSheet(tab.id)}
                    disabled={status === 'submitting'}
                  >
                    {tab.short}
                  </button>
                ))}
              </nav>
            )}
          </header>

          <h1>Player Feedback</h1>

          {status === 'submitted' ? (
            <div className="ending-feedback-thanks" role="status" aria-live="polite">
              <strong>Thank you for your feedback!</strong>
              <p>Your debrief has been recorded. Returning to the main menu…</p>
              <button
                type="button"
                className="ending-feedback-submit"
                onClick={onDone}
              >
                Return Now
              </button>
            </div>
          ) : (
            <>
              <div className="ending-feedback-sheet-bar">
                <h2>{SHEETS[sheet].title}</h2>
                <span>Sheet {sheet + 1} of 3</span>
              </div>

              <div ref={scrollRef} className="ending-feedback-scroll">
                {sheet === 0 && (
                  <div className="ending-feedback-ratings">
                    <p className="ending-feedback-hint">
                      Rate each from 1 (Poor) to 5 (Great). Every item is optional — you can submit from any sheet.
                    </p>
                    {EXPERIENCE_RATING_FIELDS.map((row) => (
                      <div className="ending-feedback-rating-row" key={row.key}>
                        <span>{row.label}</span>
                        <div className="ending-feedback-scale" role="radiogroup" aria-label={row.label}>
                          {[1, 2, 3, 4, 5].map((value) => (
                            <button
                              key={value}
                              type="button"
                              className="ending-feedback-pip"
                              role="radio"
                              aria-checked={ratings[row.key] === value}
                              disabled={status === 'submitting'}
                              onClick={() => updateRating(row.key, value)}
                              onKeyDown={(e) =>
                                handleRadioGroupKeyDown(e, [1, 2, 3, 4, 5], ratings[row.key], (val) =>
                                  setRatings((prev) => ({ ...prev, [row.key]: val })),
                                )
                              }
                            >
                              {value}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {sheet === 1 && (
                  <div className="ending-feedback-choices">
                    <p className="ending-feedback-hint">
                      Select the closest answer for any questions you want to share. All questions are optional.
                    </p>
                    {GAMEPLAY_CHOICE_FIELDS.map((row) => {
                      const optionValues = row.options.map((o) => o.value);
                      return (
                        <div className="ending-feedback-choice-group" key={row.key}>
                          <span>{row.question}</span>
                          <div className="ending-feedback-pills" role="radiogroup" aria-label={row.question}>
                            {row.options.map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                className="ending-feedback-pill"
                                role="radio"
                                aria-checked={choices[row.key] === opt.value}
                                disabled={status === 'submitting'}
                                onClick={() => updateChoice(row.key, opt.value)}
                                onKeyDown={(e) =>
                                  handleRadioGroupKeyDown(
                                    e,
                                    optionValues,
                                    choices[row.key],
                                    (val) =>
                                      setChoices((prev) => ({
                                        ...prev,
                                        [row.key]: val,
                                      }) as FeedbackChoiceAnswersV2),
                                  )
                                }
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {sheet === 2 && (
                  <div className="ending-feedback-textareas">
                    <p className="ending-feedback-hint">
                      All written fields are optional. Share as much or as little as you like.
                    </p>
                    {WRITTEN_FEEDBACK_FIELDS.map((row) => (
                      <label key={row.key}>
                        <span>{row.label}</span>
                        <textarea
                          rows={4}
                          maxLength={MAX_WRITTEN_TEXT_LENGTH}
                          disabled={status === 'submitting'}
                          value={written[row.key]}
                          onChange={(e) =>
                            setWritten((prev) => ({ ...prev, [row.key]: e.target.value }))
                          }
                          placeholder={row.placeholder}
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {errorMessage && (
                <p className="ending-feedback-error" role="alert">
                  {errorMessage}
                </p>
              )}

              <p className="ending-feedback-notice">
                Anonymous questionnaire: no name, email, account, or IP address is stored with your feedback. Only your answers, game version, and shift summary (ending, verdicts, accuracy, duration) are attached.
              </p>

              <footer className="ending-feedback-footer">
                <button
                  type="button"
                  className="ending-report-return"
                  onClick={onDone}
                  disabled={status === 'submitting'}
                >
                  Cancel
                </button>
                <div className="ending-feedback-nav-actions">
                  {sheet > 0 && (
                    <button
                      type="button"
                      className="ending-feedback-nav-btn"
                      onClick={() => goToSheet((sheet - 1) as 0 | 1)}
                      disabled={status === 'submitting'}
                    >
                      ‹ Back
                    </button>
                  )}
                  {sheet < 2 && (
                    <button
                      type="button"
                      className="ending-feedback-nav-btn"
                      onClick={() => goToSheet((sheet + 1) as 1 | 2)}
                      disabled={status === 'submitting'}
                    >
                      Next ›
                    </button>
                  )}
                  <button
                    type="submit"
                    className="ending-feedback-submit"
                    disabled={!hasAnyInput || status === 'submitting'}
                  >
                    {status === 'submitting'
                      ? 'Sending…'
                      : status === 'error'
                        ? 'Retry Submit'
                        : 'Submit Feedback'}
                  </button>
                </div>
              </footer>
            </>
          )}
        </form>
      </div>
    </section>
  );
}
