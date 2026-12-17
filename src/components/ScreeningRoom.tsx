import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { GameStoreAdapter } from '../contracts';
import { InterrogationScene } from './InterrogationScene';

export function ScreeningRoom({ store }: { store: GameStoreAdapter }) {
  const view = useSyncExternalStore(store.subscribe, store.getView);
  const { phase, sessionId, presentation, dialogue, availableInteractions } = view;
  const { subjectId, subjectDisplayName, characterState, doorState, pendingTransition } = presentation;
  const arrivalId = pendingTransition?.kind === 'subject_entrance_complete'
    ? pendingTransition.transitionId
    : undefined;

  useEffect(() => {
    if (store.getView().phase === 'session_init') store.dispatch({ type: 'start_session' });
  }, [store]);

  const finishArrival = useCallback(() => {
    if (arrivalId) store.dispatch({
      type: 'acknowledge_transition',
      kind: 'subject_entrance_complete',
      sessionId,
      transitionId: arrivalId,
    });
  }, [store, sessionId, arrivalId]);

  const subject = subjectId && characterState
    ? { id: subjectId, pose: characterState, label: subjectDisplayName ?? 'Subject' }
    : undefined;

  return (
    <main className="scene-viewport" data-phase={phase}>
      <InterrogationScene
        door={doorState}
        subject={subject}
        callPressed={Boolean(arrivalId)}
        onCall={() => store.dispatch({ type: 'call_subject' })}
        canCall={availableInteractions.canCallSubject}
        onArrivalComplete={arrivalId ? finishArrival : undefined}
        overlays={phase === 'introduction' && dialogue ? (
          <section className="screening-caption" aria-label="Introduction">
            <div className="screening-caption-copy" aria-live="polite">
              <h1>{dialogue.currentLine.speaker === 'officer' ? 'Officer' : subjectDisplayName}</h1>
              <p>{dialogue.currentLine.text}</p>
            </div>
            <button
              key={`${sessionId}/${dialogue.playbackInstanceId}/${dialogue.currentLine.lineId}`}
              type="button"
              disabled={!availableInteractions.canAdvanceDialogue}
              onClick={() => store.dispatch({
                type: 'advance_dialogue',
                sessionId,
                playbackInstanceId: dialogue.playbackInstanceId,
                expectedLineId: dialogue.currentLine.lineId,
              })}
            >Continue</button>
          </section>
        ) : phase === 'investigation' ? (
          <p className="screening-status" role="status">
            {view.documents.length} records on file <span aria-hidden="true">·</span> {view.inquiryBalance.remaining} inquiries remaining
          </p>
        ) : undefined}
      />
    </main>
  );
}
