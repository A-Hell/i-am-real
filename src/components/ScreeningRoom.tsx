import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { GameStoreAdapter, GameViewProjection, QuestionOptionView } from '../contracts';
import { DialoguePanel, QuestionPanel, type QuestionMenu } from './DialoguePanel';
import { DocumentInspection } from './DocumentInspection';
import { InterrogationScene } from './InterrogationScene';
import { Notebook } from './Notebook';
import '../styles/investigation.css';

export function ScreeningRoom({ store }: { store: GameStoreAdapter }) {
  const view = useSyncExternalStore(store.subscribe, store.getView);
  useEffect(() => {
    if (store.getView().phase === 'session_init') store.dispatch({ type: 'start_session' });
  }, [store]);

  return <ScreeningSession key={`${view.sessionId}/${view.caseIndex}`} store={store} view={view} />;
}

function ScreeningSession({ store, view }: { store: GameStoreAdapter; view: GameViewProjection }) {
  const { phase, sessionId, presentation, dialogue, availableInteractions, questions, inquiryBalance } = view;
  const { subjectId, subjectDisplayName, characterState, doorState, pendingTransition } = presentation;
  const [menu, setMenu] = useState<QuestionMenu | null>(null);
  const [overlay, setOverlay] = useState<'documents' | 'notebook' | null>(null);
  const arrivalId = pendingTransition?.kind === 'subject_entrance_complete' ? pendingTransition.transitionId : undefined;

  const finishArrival = useCallback(() => {
    if (arrivalId) store.dispatch({
      type: 'acknowledge_transition',
      kind: 'subject_entrance_complete',
      sessionId,
      transitionId: arrivalId,
    });
  }, [store, sessionId, arrivalId]);

  const canInspect = availableInteractions.canInspectDocuments && view.documents.length > 0;
  const canAsk = availableInteractions.canAskQuestions;
  const subjectName = subjectDisplayName ?? 'Subject';
  const subject = subjectId && characterState
    ? { id: subjectId, pose: characterState, label: subjectName, blink: true }
    : undefined;

  function ask(option: QuestionOptionView) {
    if (!canAsk || !option.canAskNow) return;
    const result = store.dispatch({ type: 'ask_question', questionId: option.questionId });
    if (result.accepted && option.category === 'contextual') {
      setOverlay(null);
      setMenu(null);
    }
  }

  return (
    <main className="scene-viewport" data-phase={phase}>
      <InterrogationScene
        door={doorState}
        subject={subject}
        callPressed={Boolean(arrivalId)}
        onCall={() => store.dispatch({ type: 'call_subject' })}
        canCall={availableInteractions.canCallSubject}
        onArrivalComplete={arrivalId ? finishArrival : undefined}
        onSubject={canAsk && !menu ? () => setMenu('categories') : undefined}
        onDocuments={canInspect ? () => setOverlay('documents') : undefined}
        onNotebook={availableInteractions.canOpenNotebook ? () => setOverlay('notebook') : undefined}
        overlays={
          <>
            {dialogue && (
              <DialoguePanel key={`${dialogue.playbackInstanceId}/${dialogue.currentLine.lineId}`}
                dialogue={dialogue} subjectName={subjectName} canAdvance={availableInteractions.canAdvanceDialogue}
                onAdvance={() => store.dispatch({
                  type: 'advance_dialogue',
                  sessionId,
                  playbackInstanceId: dialogue.playbackInstanceId,
                  expectedLineId: dialogue.currentLine.lineId,
                })} />
            )}
            {!dialogue && canAsk && menu && (
              <QuestionPanel menu={menu} questions={questions} balance={inquiryBalance} canAsk={canAsk}
                onAsk={ask} onSelect={setMenu} onClose={() => setMenu(null)} />
            )}
            {overlay === 'documents' && canInspect && (
              <DocumentInspection documents={view.documents} questions={questions} balance={inquiryBalance}
                canAsk={canAsk} onAsk={ask} onClose={() => setOverlay(null)} />
            )}
            {overlay === 'notebook' && availableInteractions.canOpenNotebook && (
              <Notebook testimony={view.testimony} journal={view.journal} onClose={() => setOverlay(null)} />
            )}
          </>
        }
      />
    </main>
  );
}
