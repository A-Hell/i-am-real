import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type {
  DocumentRecordId,
  EvidenceId,
  GameStoreAdapter,
  GameViewProjection,
  QuestionOptionView,
  SessionId,
  TransitionId,
  UnorderedPairKey,
  Verdict,
} from '../contracts';
import {
  playAudioCue,
  playNotebookSound,
  playPageTurnSound,
  playPaperRustleSound,
  playPaperSound,
  playStampPickupSound,
  unlockAudio,
} from '../scene/audio';
import { DialoguePanel, QuestionPanel, type QuestionMenu } from './DialoguePanel';
import { DocumentInspection } from './DocumentInspection';
import { EvidenceComparison } from './EvidenceComparison';
import { Handbook } from './Handbook';
import { InterrogationScene, type StampPickupOrigin } from './InterrogationScene';
import { Notebook, type NotebookTab } from './Notebook';
import {
  OnboardingTutorial,
  TUTORIAL_SEQUENCE,
  TutorialInlinePrompt,
  type TutorialStep,
} from './OnboardingTutorial';
import '../styles/investigation.css';

const shownShiftNotices = new Set<string>();

export function ScreeningRoom({ store, audioReady = true }: { store: GameStoreAdapter; audioReady?: boolean }) {
  const view = useSyncExternalStore(store.subscribe, store.getView);
  const playedAudioIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (store.getView().phase === 'session_init') store.dispatch({ type: 'start_session' });
  }, [store]);

  useEffect(() => {
    if (!audioReady) return;
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [audioReady]);

  useEffect(() => {
    for (const ev of view.presentation.audioEvents) {
      if (playedAudioIdsRef.current.has(ev.eventId)) continue;
      playedAudioIdsRef.current.add(ev.eventId);
      playAudioCue(ev.cueId);
    }
  }, [view.presentation.audioEvents]);

  return <ScreeningSession key={`${view.sessionId}/${view.caseIndex}`} store={store} view={view} audioReady={audioReady} />;
}

function ScreeningSession({ store, view, audioReady }: { store: GameStoreAdapter; view: GameViewProjection; audioReady: boolean }) {
  const { phase, sessionId, presentation, dialogue, availableInteractions, questions, inquiryBalance, pins, verdict } = view;
  const { subjectId, subjectDisplayName, characterState, doorState, pendingTransition, showVerdictStampImpression } = presentation;
  const [menu, setMenu] = useState<QuestionMenu | null>(null);
  const [overlay, setOverlay] = useState<'documents' | 'notebook' | 'comparison' | 'handbook' | null>(null);
  const [comparisonReturnTo, setComparisonReturnTo] = useState<'documents' | 'notebook' | null>(null);
  const [docPageIndex, setDocPageIndex] = useState(0);
  const [notebookTab, setNotebookTab] = useState<NotebookTab>('testimony');
  const [notebookLeaf, setNotebookLeaf] = useState(0);
  const [handbookSpread, setHandbookSpread] = useState(0);
  const [heldStamp, setHeldStamp] = useState<Verdict | null>(null);
  const [stampPickup, setStampPickup] = useState<StampPickupOrigin | null>(null);
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);
  const [remainingBanner, setRemainingBanner] = useState<{ remaining: number; completed: number; total: number } | null>(null);
  const [tutorialDismissed, setTutorialDismissed] = useState(() => view.caseIndex !== 0);
  const [tourIndex, setTourIndex] = useState(0);
  const noticeTimerRef = useRef<number | null>(null);
  const noticeIdRef = useRef(0);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const onReset = () => {
      if (view.caseIndex === 0) {
        setTutorialDismissed(false);
        setTourIndex(0);
      }
    };
    window.addEventListener('iar:dev-reset-tutorial', onReset);
    return () => window.removeEventListener('iar:dev-reset-tutorial', onReset);
  }, [view.caseIndex]);

  const showNotice = useCallback((text: string) => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    const nextId = ++noticeIdRef.current;
    setNotice({ id: nextId, text });
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(current => (current?.id === nextId ? null : current));
      noticeTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => () => {
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
  }, []);

  useEffect(() => {
    if (phase === 'awaiting_call' && view.caseIndex === 0 && tutorialDismissed && !shownShiftNotices.has(sessionId)) {
      shownShiftNotices.add(sessionId);
      showNotice('Review the Officer Handbook before beginning your shift.');
    }
  }, [phase, sessionId, showNotice, tutorialDismissed, view.caseIndex]);

  useEffect(() => {
    if (phase !== 'awaiting_call' || view.caseIndex < 1 || view.caseIndex >= view.totalCases) {
      setRemainingBanner(null);
      return;
    }
    setRemainingBanner({
      remaining: view.totalCases - view.caseIndex,
      completed: view.caseIndex,
      total: view.totalCases,
    });
    const timer = window.setTimeout(() => setRemainingBanner(null), 3200);
    return () => window.clearTimeout(timer);
  }, [phase, view.caseIndex, view.totalCases]);

  const arrivalId = pendingTransition?.kind === 'subject_entrance_complete' ? pendingTransition.transitionId : undefined;
  const departureId = pendingTransition?.kind === 'subject_departure_complete' ? pendingTransition.transitionId : undefined;
  const stampCue = pendingTransition?.kind === 'stamp_impact_complete' ? pendingTransition : null;

  const finishArrival = useCallback(() => {
    if (arrivalId) {
      store.dispatch({
        type: 'acknowledge_transition',
        kind: 'subject_entrance_complete',
        sessionId,
        transitionId: arrivalId,
      });
    }
  }, [store, sessionId, arrivalId]);

  const finishDeparture = useCallback(() => {
    if (departureId) {
      store.dispatch({
        type: 'acknowledge_transition',
        kind: 'subject_departure_complete',
        sessionId,
        transitionId: departureId,
      });
    }
  }, [store, sessionId, departureId]);

  const cancelHeldStamp = useCallback(() => {
    setHeldStamp(null);
    setStampPickup(null);
  }, []);

  useEffect(() => {
    if (!heldStamp) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        cancelHeldStamp();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [heldStamp, cancelHeldStamp]);

  const inDialogue = Boolean(dialogue);
  const rawTutorialStep: TutorialStep | null =
    tutorialDismissed || view.caseIndex !== 0
      ? null
      : phase === 'awaiting_call'
        ? 'call'
        : phase === 'awaiting_introduction'
          ? 'subject'
          : phase === 'investigation' && !inDialogue
            ? (TUTORIAL_SEQUENCE[tourIndex] ?? null)
            : null;
  const activeTutorialStep: TutorialStep | null = audioReady && overlay === null ? rawTutorialStep : null;
  const tutorialActive = activeTutorialStep !== null;
  const tutorialPreviewQuestions = activeTutorialStep === 'questions';
  const tutorialOverlayOpenedRef = useRef<'notebook' | 'documents_pin' | null>(null);

  const handleSkipTutorial = useCallback(() => {
    setTutorialDismissed(true);
    tutorialOverlayOpenedRef.current = null;
    setMenu(null);
  }, []);

  const handleContinueTutorial = useCallback(() => {
    setTourIndex(prev => {
      const next = prev + 1;
      if (next >= TUTORIAL_SEQUENCE.length) {
        setTutorialDismissed(true);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (tutorialDismissed || view.caseIndex !== 0) return;
    const currentStep = TUTORIAL_SEQUENCE[tourIndex];
    if (currentStep === 'notebook' && overlay === 'notebook') {
      tutorialOverlayOpenedRef.current = 'notebook';
      return;
    }
    if (currentStep === 'documents_pin' && overlay === 'documents') {
      tutorialOverlayOpenedRef.current = 'documents_pin';
      return;
    }
    if (overlay === null && currentStep === 'notebook' && tutorialOverlayOpenedRef.current === 'notebook') {
      tutorialOverlayOpenedRef.current = null;
      handleContinueTutorial();
      return;
    }
    if (overlay === null && currentStep === 'documents_pin' && tutorialOverlayOpenedRef.current === 'documents_pin') {
      tutorialOverlayOpenedRef.current = null;
      if (pins.activePins.length >= 2) {
        handleContinueTutorial();
      }
      return;
    }
    if (overlay === null && currentStep === 'pin_compare' && pins.activePins.length < 2) {
      setTourIndex(TUTORIAL_SEQUENCE.indexOf('documents_pin'));
    }
  }, [handleContinueTutorial, overlay, pins.activePins.length, tourIndex, tutorialDismissed, view.caseIndex]);

  const canInspect = availableInteractions.canInspectDocuments && view.documents.length > 0;
  const canAsk = availableInteractions.canAskQuestions && !inDialogue;
  const canBeginIntro = availableInteractions.canBeginIntroduction && !inDialogue;
  const subjectName = subjectDisplayName ?? 'Subject';
  const subject = subjectId && characterState
    ? { id: subjectId, pose: characterState, label: subjectName, blink: true }
    : undefined;

  function ask(option: QuestionOptionView) {
    if (!canAsk || !option.canAskNow) return;
    const result = store.dispatch({ type: 'ask_question', questionId: option.questionId });
    if (result.accepted && option.category === 'contextual') {
      setOverlay(null);
      setComparisonReturnTo(null);
      setMenu(null);
    }
  }

  function handlePin(evidenceId: EvidenceId) {
    store.dispatch({ type: 'pin_evidence', evidenceId });
  }

  function handleUnpin(evidenceId: EvidenceId) {
    store.dispatch({ type: 'unpin_evidence', evidenceId });
  }

  function openComparison(from: 'documents' | 'notebook' | null) {
    setMenu(null);
    playPaperRustleSound();
    setComparisonReturnTo(from);
    setOverlay('comparison');
  }

  function closeComparison() {
    setOverlay(comparisonReturnTo);
    setComparisonReturnTo(null);
  }

  function handleEnquire(pairKey: UnorderedPairKey) {
    const res = store.dispatch({ type: 'submit_confrontation', expectedPairKey: pairKey });
    if (res.accepted) {
      setOverlay(null);
      setComparisonReturnTo(null);
      setMenu(null);
      if (!tutorialDismissed && view.caseIndex === 0) {
        const currentStep = TUTORIAL_SEQUENCE[tourIndex];
        if (currentStep === 'documents_pin' || currentStep === 'pin_compare') {
          tutorialOverlayOpenedRef.current = null;
          setTourIndex(TUTORIAL_SEQUENCE.indexOf('stamps'));
        }
      }
    }
  }

  function handlePickUpStamp(picked: Verdict, origin: StampPickupOrigin) {
    if (!availableInteractions.canApplyVerdict) return;
    playStampPickupSound();
    setHeldStamp(picked);
    setStampPickup(origin);
    setMenu(null);
    setComparisonReturnTo(null);
    setDocPageIndex(0);
    setOverlay('documents');
  }

  function handleApplyVerdict(targetDocumentId: DocumentRecordId) {
    if (!heldStamp) return;
    const res = store.dispatch({
      type: 'apply_verdict',
      targetDocumentId,
      verdict: heldStamp,
    });
    if (res.accepted) {
      setHeldStamp(null);
      setStampPickup(null);
    }
  }

  const handleStampImpactAck = useCallback(
    (ackSessionId: SessionId, transitionId: TransitionId) => {
      store.dispatch({
        type: 'acknowledge_transition',
        sessionId: ackSessionId,
        transitionId,
        kind: 'stamp_impact_complete',
      });
    },
    [store],
  );

  const handleStampLiftComplete = useCallback(() => {
    // PH04-A05: Keep the stamped HRA document open until the player manually closes it.
  }, []);

  const handleCloseDocuments = useCallback(() => {
    cancelHeldStamp();
    if (availableInteractions.canCloseVerdictDocument) {
      store.dispatch({ type: 'close_verdict_document', sessionId });
    }
    setOverlay(null);
  }, [availableInteractions.canCloseVerdictDocument, cancelHeldStamp, sessionId, store]);

  return (
    <main className="scene-viewport" data-phase={phase}>
      <InterrogationScene
        door={doorState}
        subject={subject}
        callPressed={Boolean(arrivalId)}
        onCall={!inDialogue && (!tutorialActive || activeTutorialStep === 'call') ? () => store.dispatch({ type: 'call_subject' }) : undefined}
        canCall={availableInteractions.canCallSubject && !inDialogue && (!tutorialActive || activeTutorialStep === 'call')}
        onArrivalComplete={arrivalId ? finishArrival : undefined}
        onDepartureComplete={departureId ? finishDeparture : undefined}
        onSubject={
          canBeginIntro && (!tutorialActive || activeTutorialStep === 'subject')
            ? () => store.dispatch({ type: 'begin_introduction' })
            : canAsk && !menu && !heldStamp && !tutorialActive
              ? () => setMenu('categories')
              : undefined
        }
        onDocuments={canInspect && !heldStamp ? () => {
          if (tutorialActive && activeTutorialStep !== 'documents_pin') return;
          if (phase === 'awaiting_introduction') {
            showNotice('Speak to the subject before opening their files.');
            return;
          }
          setMenu(null);
          playPaperSound();
          setOverlay('documents');
        } : undefined}
        documentsDisabled={inDialogue || (tutorialActive && activeTutorialStep !== 'documents_pin')}
        documentsLocked={phase === 'awaiting_introduction'}
        onHandbook={availableInteractions.canOpenHandbook && !heldStamp && !inDialogue && !tutorialActive ? () => { setMenu(null); playNotebookSound(); setOverlay('handbook'); } : undefined}
        onNotebook={availableInteractions.canOpenNotebook && !heldStamp && !inDialogue && (!tutorialActive || activeTutorialStep === 'notebook') ? () => { setMenu(null); playNotebookSound(); setOverlay('notebook'); } : undefined}
        evidencePins={pins.activePins}
        onOpenEvidenceComparison={
          phase === 'investigation' && !heldStamp && !inDialogue && (!tutorialActive || activeTutorialStep === 'pin_compare') ? () => openComparison(null) : undefined
        }
        canPickUpStamp={availableInteractions.canApplyVerdict && !inDialogue && !tutorialActive}
        stampLocked={phase === 'awaiting_introduction'}
        onBlockedStamp={() => showNotice('Speak to the subject before stamping a verdict.')}
        heldStamp={heldStamp}
        onPickUpStamp={handlePickUpStamp}
        onCancelHeldStamp={cancelHeldStamp}
        overlays={
          <>
            {remainingBanner && phase === 'awaiting_call' && overlay === null && (
              <div className="remaining-subjects-banner" role="status" aria-live="polite">
                <strong>
                  {remainingBanner.remaining} {remainingBanner.remaining === 1 ? 'subject' : 'subjects'} remaining
                </strong>
                <span>
                  {remainingBanner.completed} / {remainingBanner.total} completed
                </span>
              </div>
            )}
            {notice && overlay !== 'documents' && (
              <div key={notice.id} className="stage-notice" role="status" aria-live="polite">
                {notice.text}
              </div>
            )}
            {dialogue && overlay === null && (
              <DialoguePanel
                key={`${dialogue.playbackInstanceId}/${dialogue.currentLine.lineId}`}
                dialogue={dialogue}
                subjectId={subjectId}
                subjectName={subjectName}
                canAdvance={availableInteractions.canAdvanceDialogue}
                onAdvance={() => store.dispatch({
                  type: 'advance_dialogue',
                  sessionId,
                  playbackInstanceId: dialogue.playbackInstanceId,
                  expectedLineId: dialogue.currentLine.lineId,
                })}
              />
            )}
            {!dialogue && canAsk && (menu || tutorialPreviewQuestions) && (
              <QuestionPanel
                menu={tutorialPreviewQuestions ? 'categories' : menu!}
                questions={questions}
                balance={inquiryBalance}
                canAsk={canAsk && !tutorialPreviewQuestions}
                onAsk={ask}
                onSelect={tutorialPreviewQuestions ? () => {} : setMenu}
                onClose={tutorialPreviewQuestions ? () => {} : () => setMenu(null)}
              />
            )}
            {activeTutorialStep && (
              <OnboardingTutorial
                step={activeTutorialStep}
                onContinue={handleContinueTutorial}
                onSkip={handleSkipTutorial}
              />
            )}
            {overlay === 'documents' && canInspect && (
              <DocumentInspection
                documents={view.documents}
                questions={questions}
                balance={inquiryBalance}
                canAsk={canAsk}
                pins={pins}
                canPinAdd={availableInteractions.canPinAdd}
                canPinReplace={availableInteractions.canPinReplace}
                canPinRemove={availableInteractions.canPinRemove}
                pageIndex={docPageIndex}
                onPageChange={(next, changesRecord) => {
                  if (changesRecord) playPaperRustleSound();
                  else playPageTurnSound();
                  setDocPageIndex(next);
                }}
                onPin={handlePin}
                onUnpin={handleUnpin}
                onOpenComparison={() => openComparison('documents')}
                onAsk={ask}
                onClose={handleCloseDocuments}
                heldStamp={heldStamp}
                stampPickup={stampPickup}
                committedVerdict={verdict.committedVerdict}
                showVerdictStampImpression={showVerdictStampImpression}
                pendingStampTransition={stampCue}
                sessionId={sessionId}
                onTargetHover={() => {}}
                notice={notice}
                onNotice={showNotice}
                tutorialPrompt={
                  !tutorialDismissed && view.caseIndex === 0 && TUTORIAL_SEQUENCE[tourIndex] === 'documents_pin' ? (
                    <TutorialInlinePrompt
                      text={
                        pins.activePins.length === 0
                          ? 'Click 2 details to pin them as clues — try Full Name on page 1 and Name on page 3 (0/2).'
                          : pins.activePins.length === 1
                            ? '1/2 pinned — click a second detail (such as Name on page 3) to pin it.'
                            : '2/2 pinned! Close the files to see your pinned stack on the desk, or click the 2/2 pinned button.'
                      }
                      onSkip={handleSkipTutorial}
                    />
                  ) : undefined
                }
                onApplyVerdict={handleApplyVerdict}
                onStampImpactAck={handleStampImpactAck}
                onStampLiftComplete={handleStampLiftComplete}
                onCancelHeldStamp={cancelHeldStamp}
              />
            )}
            {overlay === 'notebook' && availableInteractions.canOpenNotebook && (
              <Notebook
                testimony={view.testimony}
                journal={view.journal}
                pins={pins}
                canPinAdd={availableInteractions.canPinAdd}
                canPinReplace={availableInteractions.canPinReplace}
                canPinRemove={availableInteractions.canPinRemove}
                page={notebookTab}
                leaf={notebookLeaf}
                onPageChange={setNotebookTab}
                onLeafChange={next => { playPageTurnSound(); setNotebookLeaf(next); }}
                onPin={handlePin}
                onUnpin={handleUnpin}
                onOpenComparison={() => openComparison('notebook')}
                onClose={() => setOverlay(null)}
              />
            )}
            {overlay === 'comparison' && (
              <EvidenceComparison
                pins={pins}
                canRemove={availableInteractions.canPinRemove}
                onRemove={handleUnpin}
                onEnquire={handleEnquire}
                onClose={closeComparison}
                tutorialPrompt={
                  !tutorialDismissed && view.caseIndex === 0 && (TUTORIAL_SEQUENCE[tourIndex] === 'documents_pin' || TUTORIAL_SEQUENCE[tourIndex] === 'pin_compare') ? (
                    <TutorialInlinePrompt
                      text={
                        pins.activePins.length >= 2
                          ? 'Press Enquire to ask the subject about these two clues.'
                          : 'Pin 2 clues first so you can compare them and press Enquire.'
                      }
                      onSkip={handleSkipTutorial}
                    />
                  ) : undefined
                }
              />
            )}
            {overlay === 'handbook' && availableInteractions.canOpenHandbook && (
              <Handbook
                spread={handbookSpread}
                onSpreadChange={next => { playPageTurnSound(); setHandbookSpread(next); }}
                onClose={() => setOverlay(null)}
              />
            )}
          </>
        }
      />
    </main>
  );
}
