/**
 * Typed contract-usage fixtures demonstrating presentation consumption across:
 * 1. Investigation with repeatable observation rows & cell pinning
 * 2. Zero-balance replay & Hayes special prompt eligibility
 * 3. Stamp impact sequencing
 * 4. Hidden finale cue
 * 5. Terminal post-shift report
 * Status: REVISED DRAFT — awaiting final Head Agent and Codex review.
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
    canAdvanceDialogue: false,
    canAskQuestions: true,
    canPinAdd: true,
    canPinReplace: false,
    canPinRemove: false,
    canEnquire: false,
    canApplyVerdict: true,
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
          rowId: 'row.hayes-observations.hr012',
          cells: [
            {
              columnId: 'unit',
              label: 'Unit',
              widthPercent: 14,
              status: 'present',
              value: 'HR-012',
              evidenceId: 'ev.hayes.obs.hr012.unit',
            },
            {
              columnId: 'handler',
              label: 'Handler',
              widthPercent: 20,
              status: 'present',
              value: 'Elizabeth (Spouse)',
              evidenceId: 'ev.hayes.obs.hr012.handler',
            },
            {
              columnId: 'status',
              label: 'Status',
              widthPercent: 16,
              status: 'present',
              value: 'STABLE',
              evidenceId: null,
            },
            {
              columnId: 'observation',
              label: 'Observation',
              widthPercent: 34,
              status: 'present',
              value: 'Subject recalled: "I hated fishing, but I went because it made him happy."',
              evidenceId: 'ev.hayes.obs.hr012.observation',
            },
            {
              columnId: 'recommendation',
              label: 'Recommendation',
              widthPercent: 16,
              status: 'present',
              value: 'Continue deployment.',
              evidenceId: null,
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
      entryId: 'journal-thursday',
      heading: 'Thursday',
      body: 'I hated fishing, but I went because it made him happy.',
    },
  ],
  pins: {
    activePins: [
      {
        evidenceId: 'ev.hayes.obs.hr012.observation',
        location: {
          kind: 'doc_cell',
          recordId: 'hayes-observations',
          rowId: 'row.hayes-observations.hr012',
          columnId: 'observation',
        },
        displayLabel: 'Observation (HR-012)',
        displayValue: 'Subject recalled: "I hated fishing, but I went because it made him happy."',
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

export const SAMPLE_STAMP_IMPACT_CUE_VIEW: GameViewProjection = {
  ...SAMPLE_REPEATABLE_AND_ZERO_BALANCE_VIEW,
  caseIndex: 0,
  phase: 'verdict_committed',
  availableInteractions: {
    canCallSubject: false,
    canAdvanceDialogue: false,
    canAskQuestions: false,
    canPinAdd: false,
    canPinReplace: false,
    canPinRemove: false,
    canEnquire: false,
    canApplyVerdict: false,
    canOpenHandbook: false,
    canOpenNotebook: false,
    canInspectDocuments: true,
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
    subjectDisplayName: 'Mara Ellis',
    characterState: 'neutral',
    doorState: 'closed',
    pendingTransition: {
      transitionId: 'tr_stamp_01',
      kind: 'stamp_impact_complete',
      subjectId: 'mara',
    },
    audioEvents: [{ eventId: 'aud_stamp_01', cueId: 'sfx.stamp_impact' }],
    endingRoute: null,
    showVerdictStampImpression: true,
  },
};

export const SAMPLE_HIDDEN_FINALE_CUE_VIEW: GameViewProjection = {
  ...SAMPLE_REPEATABLE_AND_ZERO_BALANCE_VIEW,
  phase: 'hidden_ending_finale',
  availableInteractions: {
    canCallSubject: false,
    canAdvanceDialogue: false,
    canAskQuestions: false,
    canPinAdd: false,
    canPinReplace: false,
    canPinRemove: false,
    canEnquire: false,
    canApplyVerdict: false,
    canOpenHandbook: false,
    canOpenNotebook: false,
    canInspectDocuments: false,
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
  ...SAMPLE_REPEATABLE_AND_ZERO_BALANCE_VIEW,
  phase: 'shift_complete',
  availableInteractions: {
    canCallSubject: false,
    canAdvanceDialogue: false,
    canAskQuestions: false,
    canPinAdd: false,
    canPinReplace: false,
    canPinRemove: false,
    canEnquire: false,
    canApplyVerdict: false,
    canOpenHandbook: false,
    canOpenNotebook: false,
    canInspectDocuments: false,
  },
  documents: [],
  questions: [],
  verdict: {
    targetDocumentId: null,
    targetSlotId: 'hra_determination',
    committedVerdict: null,
    verdictHistory: [{ subjectId: 'mara', verdict: 'approved' }],
    postShiftReport: {
      rows: [
        {
          subjectId: 'mara',
          displayName: 'Mara Ellis',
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

export function samplePresentationStep(store: GameStoreAdapter): void {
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
