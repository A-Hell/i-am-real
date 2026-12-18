import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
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
import { DialoguePanel, QuestionPanel, type QuestionMenu } from './DialoguePanel';
import { DocumentInspection } from './DocumentInspection';
import { EvidenceComparison } from './EvidenceComparison';
import { InterrogationScene, type StampPickupOrigin } from './InterrogationScene';
import { Notebook, type NotebookTab } from './Notebook';
import '../styles/investigation.css';

export function ScreeningRoom({ store }: { store: GameStoreAdapter }) {
  const view = useSyncExternalStore(store.subscribe, store.getView);
  useEffect(() => {
    if (store.getView().phase === 'session_init') store.dispatch({ type: 'start_session' });
  }, [store]);

  return <ScreeningSession key={`${view.sessionId}/${view.caseIndex}`} store={store} view={view} />;
}

function ScreeningSession({ store, view }: { store: GameStoreAdapter; view: GameViewProjection }) {
  const { phase, sessionId, presentation, dialogue, availableInteractions, questions, inquiryBalance, pins, verdict } = view;
  const { subjectId, subjectDisplayName, characterState, doorState, pendingTransition, showVerdictStampImpression } = presentation;
  const [menu, setMenu] = useState<QuestionMenu | null>(null);
  const [overlay, setOverlay] = useState<'documents' | 'notebook' | 'comparison' | null>(null);
  const [comparisonReturnTo, setComparisonReturnTo] = useState<'documents' | 'notebook' | null>(null);
  const [docPageIndex, setDocPageIndex] = useState(0);
  const [notebookTab, setNotebookTab] = useState<NotebookTab>('testimony');
  const [notebookLeaf, setNotebookLeaf] = useState(0);
  const [heldStamp, setHeldStamp] = useState<Verdict | null>(null);
  const [stampPickup, setStampPickup] = useState<StampPickupOrigin | null>(null);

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

  const canInspect = availableInteractions.canInspectDocuments && view.documents.length > 0;
  const canAsk = availableInteractions.canAskQuestions;
  const canBeginIntro = availableInteractions.canBeginIntroduction;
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
    }
  }

  function handlePickUpStamp(picked: Verdict, origin: StampPickupOrigin) {
    if (!availableInteractions.canApplyVerdict) return;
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
        onCall={() => store.dispatch({ type: 'call_subject' })}
        canCall={availableInteractions.canCallSubject}
        onArrivalComplete={arrivalId ? finishArrival : undefined}
        onDepartureComplete={departureId ? finishDeparture : undefined}
        onSubject={
          canBeginIntro
            ? () => store.dispatch({ type: 'begin_introduction' })
            : canAsk && !menu && !heldStamp
              ? () => setMenu('categories')
              : undefined
        }
        onDocuments={canInspect && !heldStamp ? () => setOverlay('documents') : undefined}
        onNotebook={availableInteractions.canOpenNotebook && !heldStamp ? () => setOverlay('notebook') : undefined}
        evidencePins={pins.activePins}
        onOpenEvidenceComparison={
          phase === 'investigation' && !heldStamp ? () => openComparison(null) : undefined
        }
        canPickUpStamp={availableInteractions.canApplyVerdict}
        heldStamp={heldStamp}
        onPickUpStamp={handlePickUpStamp}
        onCancelHeldStamp={cancelHeldStamp}
        overlays={
          <>
            {dialogue && overlay === null && (
              <DialoguePanel
                key={`${dialogue.playbackInstanceId}/${dialogue.currentLine.lineId}`}
                dialogue={dialogue}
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
            {!dialogue && canAsk && menu && (
              <QuestionPanel
                menu={menu}
                questions={questions}
                balance={inquiryBalance}
                canAsk={canAsk}
                onAsk={ask}
                onSelect={setMenu}
                onClose={() => setMenu(null)}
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
                onPageChange={setDocPageIndex}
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
                onLeafChange={setNotebookLeaf}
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
              />
            )}
          </>
        }
      />
    </main>
  );
}
