/**
 * Typed contract-usage fixture demonstrating how a presentation consumer
 * reads GameViewProjection and dispatches GameCommand without implementing
 * a real case or gameplay engine.
 * Status: DRAFT — awaiting Head Agent and Codex review.
 */

import type { GameCommand } from './commands';
import type { CommandDispatcher, GameViewProjection } from './selectors';

export const SAMPLE_INVESTIGATION_VIEW: GameViewProjection = {
  phase: 'investigation',
  caseIndex: 0,
  totalCases: 11,
  availableInteractions: {
    canCallSubject: false,
    canAdvanceDialogue: false,
    canAskQuestions: true,
    canPinEvidence: true,
    canSubmitConfrontation: false,
    canApplyVerdict: true,
  },
  dialogue: null,
  documents: [
    {
      recordId: 'mara-hra',
      subjectId: 'mara',
      templateId: 'hra',
      isVerdictTarget: true,
      orderIndex: 0,
      fields: {
        name: 'Mara Ellis',
        age: '43',
        residence: '24 Ashford Street',
        occupation: 'Nurse',
        citizenId: '047-8291',
        employer: 'Central Hospital',
      },
      pinnableFieldIds: ['name', 'age', 'residence', 'citizenId', 'occupation', 'employer'],
      contextualPrompts: [],
    },
  ],
  questions: [
    {
      questionId: 'generic.history.employment',
      category: 'history',
      promptText: 'Tell me about your employment history.',
      isAnswered: false,
      effectiveCost: 1,
      allowsZeroBalance: false,
      canAskNow: true,
    },
  ],
  testimony: [],
  journal: [
    {
      entryId: 'journal-monday',
      heading: 'Monday',
      body: 'Elizabeth says I have been working too much lately.',
    },
  ],
  pins: {
    activePins: [],
    maxPins: 2,
    canEnquire: false,
    currentPairKey: null,
    isCurrentPairAlreadyConfronted: false,
  },
  inquiryBalance: {
    remaining: 5,
    max: 5,
  },
  verdict: {
    targetDocumentId: 'mara-hra',
    committedVerdict: null,
    verdictHistory: [],
  },
  presentation: {
    subjectId: 'mara',
    subjectDisplayName: 'Mara Ellis',
    characterState: 'neutral',
    doorState: 'closed',
    pendingTransition: null,
    suggestedAudioCues: ['ambience.electrical_hum', 'ambience.ventilation'],
    endingRoute: null,
  },
};

export function samplePresentationDispatch(
  view: GameViewProjection,
  dispatch: CommandDispatcher,
): void {
  if (view.availableInteractions.canAskQuestions && view.questions[0]?.canAskNow) {
    const command: GameCommand = {
      type: 'ask_question',
      questionId: view.questions[0].questionId,
    };
    dispatch(command);
  }
}
