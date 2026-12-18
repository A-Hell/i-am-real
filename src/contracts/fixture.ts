/**
 * Typed contract-usage fixtures (imported explicitly from ./fixture, excluded from index.ts).
 * Uses synthetic sample content where practical to avoid unnecessary canonical spoilers.
 * Status: FINAL DRAFT — awaiting lock.
 */

import type { GameCommand } from './commands';
import type { CommandDispatcher, GameStoreAdapter, GameViewProjection } from './selectors';

export const SAMPLE_REPEATABLE_AND_ZERO_BALANCE_VIEW: GameViewProjection = {
  sessionId: 'sess_01',
  phase: 'investigation',
  caseIndex: 10,
  totalCases: 11,
  availableInteractions: {
    canCallSubject: false,
    canBeginIntroduction: false,
    canAdvanceDialogue: false,
    canAskQuestions: true,
    canPinAdd: true,
    canPinReplace: false,
    canPinRemove: true,
    canApplyVerdict: true,
    canCloseVerdictDocument: false,
    canOpenHandbook: true,
    canOpenNotebook: true,
    canInspectDocuments: true,
  },
  dialogue: null,
  documents: [
    {
      recordId: 'hayes-hra',
      subjectId: 'hayes',
      orderIndex: 0,
      isVerdictTarget: true,
      portraitSlot: {
        portraitKey: 'hayes',
        fallbackAssetPath: 'characters/hayes/neutral.png',
      },
      issuer: null,
      priorVerdict: null,
      schema: {
        templateId: 'hra',
        title: 'General Information',
        kind: 'hra',
        seal: 'hra',
        agency: 'Human Recognition Authority',
        tagline: 'Preserving Humanity',
        subtitle: null,
        issuerLabel: null,
        classification: null,
        hasPortraitSlot: true,
        hasPriorVerdictSlot: false,
        isVerdictTargetTemplate: true,
        fields: [
          { fieldId: 'name', label: 'Full name', fullWidth: false },
          { fieldId: 'citizenId', label: 'Citizen ID', fullWidth: false },
        ],
        sections: [],
        tableColumns: [],
      },
      fields: [
        {
          fieldId: 'name',
          label: 'Full name',
          fullWidth: false,
          status: 'present',
          value: 'Arthur Hayes',
          evidenceId: 'ev.hayes.hra.name',
        },
        {
          fieldId: 'citizenId',
          label: 'Citizen ID',
          fullWidth: false,
          status: 'empty',
          value: '',
          evidenceId: null,
        },
      ],
      sections: [],
      rows: [],
    },
    {
      recordId: 'hayes-continuity',
      subjectId: 'hayes',
      orderIndex: 3,
      isVerdictTarget: false,
      portraitSlot: null,
      issuer: null,
      priorVerdict: null,
      schema: {
        templateId: 'continuity',
        title: 'Synthetic Directive',
        kind: 'classified',
        seal: 'continuity',
        agency: 'Department of Human Recognition',
        tagline: null,
        subtitle: 'Internal Directive',
        issuerLabel: null,
        classification: 'CLASSIFIED — INTERNAL ACCESS ONLY',
        hasPortraitSlot: false,
        hasPriorVerdictSlot: false,
        isVerdictTargetTemplate: false,
        fields: [],
        sections: [{ fieldId: 'objective', label: 'Programme objective', fullWidth: true }],
        tableColumns: [],
      },
      fields: [],
      sections: [
        {
          fieldId: 'objective',
          label: 'Programme objective',
          fullWidth: true,
          status: 'present',
          value: 'Synthetic directive text for contract verification.',
          evidenceId: 'ev.hayes.continuity.objective',
        },
      ],
      rows: [],
    },
    {
      recordId: 'hayes-observations',
      subjectId: 'hayes',
      orderIndex: 5,
      isVerdictTarget: false,
      portraitSlot: null,
      issuer: null,
      priorVerdict: null,
      schema: {
        templateId: 'observations',
        title: 'Routine Personnel Observation Reports',
        kind: 'reports',
        seal: 'continuity',
        agency: 'Project Continuity',
        tagline: null,
        subtitle: null,
        issuerLabel: null,
        classification: 'CLASSIFIED — INTERNAL ACCESS ONLY',
        hasPortraitSlot: false,
        hasPriorVerdictSlot: false,
        isVerdictTargetTemplate: false,
        fields: [],
        sections: [],
        tableColumns: [
          { columnId: 'unit', label: 'Unit', widthPercent: 14 },
          { columnId: 'handler', label: 'Handler', widthPercent: 20 },
          { columnId: 'status', label: 'Status', widthPercent: 16 },
          { columnId: 'observation', label: 'Observation', widthPercent: 34 },
          { columnId: 'recommendation', label: 'Recommendation', widthPercent: 16 },
        ],
      },
      fields: [],
      sections: [],
      rows: [
        {
          rowId: 'row.hayes-observations.sample01',
          cells: [
            {
              columnId: 'unit',
              label: 'Unit',
              widthPercent: 14,
              status: 'present',
              value: 'UNIT-A',
              evidenceId: 'ev.hayes.obs.sample01.unit',
            },
            {
              columnId: 'handler',
              label: 'Handler',
              widthPercent: 20,
              status: 'present',
              value: 'Handler A',
              evidenceId: 'ev.hayes.obs.sample01.handler',
            },
            {
              columnId: 'status',
              label: 'Status',
              widthPercent: 16,
              status: 'present',
              value: 'STABLE',
              evidenceId: 'ev.hayes.obs.sample01.status',
            },
            {
              columnId: 'observation',
              label: 'Observation',
              widthPercent: 34,
              status: 'present',
              value: 'Synthetic observation note.',
              evidenceId: 'ev.hayes.obs.sample01.observation',
            },
            {
              columnId: 'recommendation',
              label: 'Recommendation',
              widthPercent: 16,
              status: 'present',
              value: 'Continue deployment.',
              evidenceId: 'ev.hayes.obs.sample01.recommendation',
            },
          ],
        },
      ],
    },
  ],
  questions: [
    {
      questionId: 'generic.identity.occupation',
      category: 'identity',
      promptText: 'What do you do for a living?',
      documentRecordId: null,
      revealDelayMs: 0,
      isAnswered: true,
      effectiveCost: 0,
      allowsZeroBalance: true,
      canAskNow: true,
    },
    {
      questionId: 'hayes.ctx.project_continuity',
      category: 'contextual',
      promptText: 'What is Project Continuity?',
      documentRecordId: 'hayes-continuity',
      revealDelayMs: 1000,
      isAnswered: false,
      effectiveCost: 0,
      allowsZeroBalance: true,
      canAskNow: true,
    },
  ],
  testimony: [],
  journal: [
    {
      entryId: 'journal-sample',
      heading: 'Thursday',
      body: 'Synthetic personal journal entry.',
    },
  ],
  pins: {
    activePins: [
      {
        evidenceId: 'ev.hayes.obs.sample01.observation',
        location: {
          kind: 'doc_cell',
          recordId: 'hayes-observations',
          rowId: 'row.hayes-observations.sample01',
          columnId: 'observation',
        },
        displayLabel: 'Observation (UNIT-A)',
        displayValue: 'Synthetic observation note.',
      },
    ],
    maxPins: 2,
    canEnquire: false,
    expectedPairKey: null,
  },
  inquiryBalance: {
    remaining: 0,
    max: 5,
  },
  verdict: {
    targetDocumentId: 'hayes-hra',
    targetSlotId: 'hra_determination',
    committedVerdict: null,
    verdictHistory: [{ subjectId: 'mara', verdict: 'approved' }],
    postShiftReport: null,
  },
  presentation: {
    sessionId: 'sess_01',
    subjectId: 'hayes',
    subjectDisplayName: 'Arthur Hayes',
    characterState: 'neutral',
    doorState: 'closed',
    pendingTransition: null,
    audioEvents: [],
    endingRoute: null,
    showVerdictStampImpression: false,
  },
};

/**
 * Pre-impact stamp fixture: verdict is irreversibly committed and stamp_impact_complete is pending,
 * while persisted showVerdictStampImpression remains false and contact sound is played locally at impact.
 */
export const SAMPLE_STAMP_IMPACT_CUE_VIEW: GameViewProjection = {
  sessionId: 'sess_01',
  phase: 'verdict_committed',
  caseIndex: 0,
  totalCases: 11,
  availableInteractions: {
    canCallSubject: false,
    canBeginIntroduction: false,
    canAdvanceDialogue: false,
    canAskQuestions: false,
    canPinAdd: false,
    canPinReplace: false,
    canPinRemove: false,
    canApplyVerdict: false,
    canCloseVerdictDocument: false,
    canOpenHandbook: false,
    canOpenNotebook: false,
    canInspectDocuments: true,
  },
  dialogue: null,
  documents: [
    {
      recordId: 'mara-hra',
      subjectId: 'mara',
      orderIndex: 0,
      isVerdictTarget: true,
      portraitSlot: {
        portraitKey: 'mara',
        fallbackAssetPath: 'characters/mara/neutral.png',
      },
      issuer: null,
      priorVerdict: null,
      schema: SAMPLE_REPEATABLE_AND_ZERO_BALANCE_VIEW.documents[0].schema,
      fields: [
        {
          fieldId: 'name',
          label: 'Full name',
          fullWidth: false,
          status: 'present',
          value: 'Subject A',
          evidenceId: 'ev.mara.hra.name',
        },
      ],
      sections: [],
      rows: [],
    },
  ],
  questions: [],
  testimony: [],
  journal: [],
  pins: {
    activePins: [],
    maxPins: 2,
    canEnquire: false,
    expectedPairKey: null,
  },
  inquiryBalance: {
    remaining: 5,
    max: 5,
  },
  verdict: {
    targetDocumentId: 'mara-hra',
    targetSlotId: 'hra_determination',
    committedVerdict: 'approved',
    verdictHistory: [],
    postShiftReport: null,
  },
  presentation: {
    sessionId: 'sess_01',
    subjectId: 'mara',
    subjectDisplayName: 'Subject A',
    characterState: 'neutral',
    doorState: 'closed',
    pendingTransition: {
      transitionId: 'tr_stamp_01',
      kind: 'stamp_impact_complete',
      subjectId: 'mara',
    },
    audioEvents: [],
    endingRoute: null,
    showVerdictStampImpression: false,
  },
};

export const SAMPLE_HIDDEN_FINALE_CUE_VIEW: GameViewProjection = {
  ...SAMPLE_REPEATABLE_AND_ZERO_BALANCE_VIEW,
  phase: 'hidden_ending_finale',
  availableInteractions: {
    canCallSubject: false,
    canBeginIntroduction: false,
    canAdvanceDialogue: false,
    canAskQuestions: false,
    canPinAdd: false,
    canPinReplace: false,
    canPinRemove: false,
    canApplyVerdict: false,
    canCloseVerdictDocument: false,
    canOpenHandbook: false,
    canOpenNotebook: false,
    canInspectDocuments: false,
  },
  documents: [],
  questions: [],
  pins: {
    activePins: [],
    maxPins: 2,
    canEnquire: false,
    expectedPairKey: null,
  },
  presentation: {
    sessionId: 'sess_01',
    subjectId: 'hayes',
    subjectDisplayName: 'Arthur Hayes',
    characterState: 'standing',
    doorState: 'closed',
    pendingTransition: {
      transitionId: 'tr_finale_01',
      kind: 'hidden_finale_complete',
      subjectId: 'hayes',
    },
    audioEvents: [{ eventId: 'aud_chair_01', cueId: 'sfx.chair_scrape' }],
    endingRoute: 'project_continuity',
    showVerdictStampImpression: false,
  },
};

export const SAMPLE_TERMINAL_REPORT_VIEW: GameViewProjection = {
  sessionId: 'sess_01',
  phase: 'shift_complete',
  caseIndex: 10,
  totalCases: 11,
  availableInteractions: {
    canCallSubject: false,
    canBeginIntroduction: false,
    canAdvanceDialogue: false,
    canAskQuestions: false,
    canPinAdd: false,
    canPinReplace: false,
    canPinRemove: false,
    canApplyVerdict: false,
    canCloseVerdictDocument: false,
    canOpenHandbook: false,
    canOpenNotebook: false,
    canInspectDocuments: false,
  },
  dialogue: null,
  documents: [],
  questions: [],
  testimony: [],
  journal: [],
  pins: {
    activePins: [],
    maxPins: 2,
    canEnquire: false,
    expectedPairKey: null,
  },
  inquiryBalance: {
    remaining: 0,
    max: 5,
  },
  verdict: {
    targetDocumentId: null,
    targetSlotId: 'hra_determination',
    committedVerdict: null,
    verdictHistory: [{ subjectId: 'mara', verdict: 'approved' }],
    postShiftReport: {
      rows: [
        {
          subjectId: 'mara',
          displayName: 'Synthetic Subject A',
          actualIdentity: 'human',
          playerVerdict: 'approved',
          isCorrect: true,
        },
      ],
      totalCompletedVerdicts: 1,
      totalCorrectVerdicts: 1,
      accuracy: 1,
    },
  },
  presentation: {
    sessionId: 'sess_01',
    subjectId: null,
    subjectDisplayName: null,
    characterState: null,
    doorState: 'closed',
    pendingTransition: null,
    audioEvents: [],
    endingRoute: 'project_continuity',
    showVerdictStampImpression: false,
  },
};

/**
 * Example helper: presentation acknowledges a pending transition ONLY after
 * its visual animation or stamp-contact step has actually completed locally.
 */
export function samplePresentationStep(
  store: GameStoreAdapter,
  isTransitionContactOrAnimationComplete: boolean,
): void {
  if (!isTransitionContactOrAnimationComplete) {
    return;
  }
  const view = store.getView();
  const dispatch: CommandDispatcher = store.dispatch;
  if (view.presentation.pendingTransition) {
    const cmd: GameCommand = {
      type: 'acknowledge_transition',
      sessionId: view.sessionId,
      transitionId: view.presentation.pendingTransition.transitionId,
      kind: view.presentation.pendingTransition.kind,
    };
    dispatch(cmd);
  }
}
