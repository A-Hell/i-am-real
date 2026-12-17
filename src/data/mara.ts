import rawCaseDocuments from '../../docs/canon/case-documents.json';
import type {
  ContextualQuestionId,
  DocumentRecordId,
  EvidenceId,
  GenericQuestionId,
  JournalEntry,
  QuestionCategory,
  TestimonyId,
} from '../contracts';
import type {
  AuthoredConfrontationRule,
  AuthoredQuestionResponse,
  CanonicalDocumentRecord,
  CaseAuthoringRecord,
  ConfrontationOutcomeKind,
  ContextualInquiryDefinition,
  DialogueSequence,
  GenericQuestionDefinition,
} from '../contracts/authoring';
import { makeEvidenceId, makeUnorderedPairKey } from './documents';

export const INITIAL_JOURNAL_ENTRIES: readonly JournalEntry[] = [
  {
    entryId: 'journal-monday',
    heading: 'Monday',
    body: 'Elizabeth says I’ve been working too much lately. She’s probably right. Promised her I’d be home before dinner.',
  },
  {
    entryId: 'journal-todo',
    heading: 'Things to do',
    body: 'Pick up groceries\nGet Elizabeth something for her birthday\nFix the kitchen light\nCollect prescription',
  },
  {
    entryId: 'journal-thursday',
    heading: 'Thursday',
    body: 'Elizabeth asked about my childhood again. Told her about Father and our fishing trips. I hated fishing, but I went because it made him happy.',
  },
];

export const STANDARD_GENERIC_QUESTIONS: readonly GenericQuestionDefinition[] = [
  {
    questionId: 'generic.identity.residence',
    category: 'identity',
    promptText: 'Where do you live?',
  },
  {
    questionId: 'generic.identity.household',
    category: 'identity',
    promptText: 'Who do you live with?',
  },
  {
    questionId: 'generic.identity.occupation',
    category: 'identity',
    promptText: 'What do you do for a living?',
  },
  {
    questionId: 'generic.identity.reason_for_visit',
    category: 'identity',
    promptText: 'Why are you here?',
  },
  {
    questionId: 'generic.memory.childhood',
    category: 'memory',
    promptText: 'Where did you grow up?',
  },
  {
    questionId: 'generic.memory.first_day_work',
    category: 'memory',
    promptText: 'Describe your first day at work.',
  },
  {
    questionId: 'generic.memory.android_encounter',
    category: 'memory',
    promptText: 'Have you ever encountered an android?',
  },
  {
    questionId: 'generic.history.education',
    category: 'history',
    promptText: 'Where did you study?',
  },
  {
    questionId: 'generic.history.previous_occupation',
    category: 'history',
    promptText: 'What was your previous occupation?',
  },
  {
    questionId: 'generic.history.previous_residence',
    category: 'history',
    promptText: 'Where did you live before your current residence?',
  },
];

const MARA_INTRO: DialogueSequence = {
  sequenceId: 'mara.intro',
  lines: [
    {
      lineId: 'mara.intro.1',
      speaker: 'officer',
      text: 'Introduce yourself.',
    },
    {
      lineId: 'mara.intro.2',
      speaker: 'mara',
      text: 'Mara Ellis. I’m 43, I live on Ashford Street, and I’ve been working at Central Hospital as a nurse since 2016. I am real.',
      expression: 'neutral',
    },
  ],
};

function makeMaraGeneric(
  questionId: GenericQuestionId,
  category: QuestionCategory,
  promptText: string,
  answerText: string,
  testimonySummary: string,
): [GenericQuestionId, AuthoredQuestionResponse] {
  const testimonyId: TestimonyId = `mara.testimony.${questionId}`;
  return [
    questionId,
    {
      questionId,
      category,
      promptText,
      inquiryCost: 1,
      allowsZeroBalance: false,
      sequence: {
        sequenceId: `mara.seq.${questionId}`,
        lines: [
          {
            lineId: `mara.${questionId}.1`,
            speaker: 'officer',
            text: promptText,
          },
          {
            lineId: `mara.${questionId}.2`,
            speaker: 'mara',
            text: answerText,
            expression: 'neutral',
          },
        ],
      },
      testimonyId,
      testimonySummary,
    },
  ];
}

const MARA_GENERIC_RESPONSES: CaseAuthoringRecord['genericResponses'] = Object.fromEntries([
  makeMaraGeneric(
    'generic.identity.residence',
    'identity',
    'Where do you live?',
    '24 Ashford Street.',
    'Lives at 24 Ashford Street.',
  ),
  makeMaraGeneric(
    'generic.identity.household',
    'identity',
    'Who do you live with?',
    'My husband and daughter.',
    'Lives with her husband and daughter.',
  ),
  makeMaraGeneric(
    'generic.identity.occupation',
    'identity',
    'What do you do for a living?',
    'I’m a nurse in General Medicine.',
    'Works as a nurse in General Medicine.',
  ),
  makeMaraGeneric(
    'generic.identity.reason_for_visit',
    'identity',
    'Why are you here?',
    'Routine screening, apparently. Nobody told me much.',
    'Attending routine screening; says nobody told her much.',
  ),
  makeMaraGeneric(
    'generic.memory.childhood',
    'memory',
    'Where did you grow up?',
    'North District. Lived there most of my life.',
    'Grew up in North District and lived there most of her life.',
  ),
  makeMaraGeneric(
    'generic.memory.first_day_work',
    'memory',
    'Describe your first day at work.',
    'Nearly fainted during a procedure. Embarrassing, really.',
    'Says she nearly fainted during a procedure on her first day at work.',
  ),
  makeMaraGeneric(
    'generic.memory.android_encounter',
    'memory',
    'Have you ever encountered an android?',
    'Not that I’m aware of. Have you?',
    'Says she has not knowingly encountered an android.',
  ),
  makeMaraGeneric(
    'generic.history.education',
    'history',
    'Where did you study?',
    'North District Medical College.',
    'Studied at North District Medical College.',
  ),
  makeMaraGeneric(
    'generic.history.previous_occupation',
    'history',
    'What was your previous occupation?',
    'I worked at a small private clinic.',
    'Previously worked at a small private clinic.',
  ),
  makeMaraGeneric(
    'generic.history.previous_residence',
    'history',
    'Where did you live before your current residence?',
    'With my parents, before I got married.',
    'Lived with her parents before getting married.',
  ),
]) as unknown as CaseAuthoringRecord['genericResponses'];

function makeMaraContextual(
  questionId: ContextualQuestionId,
  documentRecordId: DocumentRecordId,
  promptText: string,
  answerText: string,
  testimonyId: TestimonyId,
  testimonySummary: string,
): ContextualInquiryDefinition {
  return {
    questionId,
    documentRecordId,
    promptText,
    revealDelayMs: 1000,
    inquiryCost: 1,
    allowsZeroBalance: false,
    sequence: {
      sequenceId: `mara.seq.${questionId}`,
      lines: [
        {
          lineId: `mara.${questionId}.1`,
          speaker: 'officer',
          text: promptText,
        },
        {
          lineId: `mara.${questionId}.2`,
          speaker: 'mara',
          text: answerText,
          expression: 'neutral',
        },
      ],
    },
    testimonyId,
    testimonySummary,
  };
}

const MARA_CONTEXTUAL_INQUIRIES: readonly ContextualInquiryDefinition[] = [
  makeMaraContextual(
    'mara.ctx.hra_residence_duration',
    'mara-hra',
    'How long have you lived at this address?',
    'About twelve years now.',
    'mara.testimony.ctx.hra_residence_duration',
    'Says she has lived at 24 Ashford Street for about twelve years.',
  ),
  makeMaraContextual(
    'mara.ctx.employment_permanent_year',
    'mara-employment',
    'When did you become a permanent employee?',
    'In 2021.',
    'mara.testimony.ctx.employment_permanent_year',
    'Became a permanent employee at Central Hospital in 2021.',
  ),
  makeMaraContextual(
    'mara.ctx.employment_responsibilities',
    'mara-employment',
    'What are your responsibilities?',
    'Patient care, medication, monitoring. Standard nursing work.',
    'mara.testimony.ctx.employment_responsibilities',
    'Describes her responsibilities as patient care, medication, and monitoring.',
  ),
  makeMaraContextual(
    'mara.ctx.contractor_previous',
    'mara-contractor',
    'Can you explain your previous contract?',
    'I worked through an agency before the hospital hired me directly.',
    'mara.testimony.ctx.contractor_previous',
    'Worked through an agency before Central Hospital hired her directly.',
  ),
];

function makeMaraConfrontation(
  id: string,
  a: EvidenceId,
  b: EvidenceId,
  outcomeKind: ConfrontationOutcomeKind,
  replyText: string,
  expression: 'neutral' | 'irritated' | 'relieved' | 'shocked',
  testimonySummary: string,
): AuthoredConfrontationRule {
  return {
    pairKey: makeUnorderedPairKey(a, b),
    outcomeKind,
    sequence: {
      sequenceId: `mara.conf.${id}`,
      lines: [
        {
          lineId: `mara.conf.${id}.1`,
          speaker: 'mara',
          text: replyText,
          expression,
        },
      ],
    },
    generatedTestimonyId: `mara.testimony.conf.${id}`,
    generatedTestimonySummary: testimonySummary,
  };
}

const evMaraIntro = makeEvidenceId('mara', 'testimony', 'mara.testimony.intro');
const evMaraResidenceTestimony = makeEvidenceId(
  'mara',
  'testimony',
  'mara.testimony.generic.identity.residence',
);
const evMaraOccupationTestimony = makeEvidenceId(
  'mara',
  'testimony',
  'mara.testimony.generic.identity.occupation',
);
const evMaraHouseholdTestimony = makeEvidenceId(
  'mara',
  'testimony',
  'mara.testimony.generic.identity.household',
);
const evMaraEducationTestimony = makeEvidenceId(
  'mara',
  'testimony',
  'mara.testimony.generic.history.education',
);
const evMaraResidenceDurationTestimony = makeEvidenceId(
  'mara',
  'testimony',
  'mara.testimony.ctx.hra_residence_duration',
);

const MARA_CONFRONTATIONS: readonly AuthoredConfrontationRule[] = [
  makeMaraConfrontation(
    'intro_vs_employment_start',
    evMaraIntro,
    makeEvidenceId('mara-employment', 'field', 'commencement'),
    'discrepancy',
    'That’s when they hired me permanently. I was working there on a contract before that. It should be in the registry.',
    'irritated',
    'Explained she worked at Central Hospital on a contract before being hired permanently in 2021.',
  ),
  makeMaraConfrontation(
    'employment_start_vs_contractor_period',
    makeEvidenceId('mara-employment', 'field', 'commencement'),
    makeEvidenceId('mara-contractor', 'field', 'contractPeriod'),
    'consistent',
    'Yes. My contract ended when they offered me a permanent position.',
    'neutral',
    'Confirmed her 2016–2021 contract ended when she took the permanent position in 2021.',
  ),
  makeMaraConfrontation(
    'intro_vs_contractor_period',
    evMaraIntro,
    makeEvidenceId('mara-contractor', 'field', 'contractPeriod'),
    'consistent',
    'That’s right. I started there in 2016.',
    'neutral',
    'Confirmed she started at Central Hospital in 2016 under the contractor registry.',
  ),
  makeMaraConfrontation(
    'residence_testimony_vs_hra',
    evMaraResidenceTestimony,
    makeEvidenceId('mara-hra', 'field', 'residence'),
    'consistent',
    'Yes, officer. That’s my address.',
    'neutral',
    'Confirmed 24 Ashford Street is her residence.',
  ),
  makeMaraConfrontation(
    'job_vs_department',
    evMaraOccupationTestimony,
    makeEvidenceId('mara-employment', 'field', 'department'),
    'consistent',
    'General Medicine. That’s where I work.',
    'neutral',
    'Confirmed she works in General Medicine.',
  ),
  makeMaraConfrontation(
    'residence_years_vs_family',
    evMaraResidenceDurationTestimony,
    evMaraHouseholdTestimony,
    'consistent',
    'We moved there together. What is this about?',
    'irritated',
    'Said she moved to Ashford Street with her family.',
  ),
  makeMaraConfrontation(
    'college_vs_occupation',
    evMaraEducationTestimony,
    makeEvidenceId('mara-hra', 'field', 'occupation'),
    'consistent',
    'Yes, I trained as a nurse.',
    'neutral',
    'Confirmed she trained as a nurse at North District Medical College.',
  ),
];

const rawDocumentsBySubject = rawCaseDocuments as unknown as Record<
  string,
  readonly CanonicalDocumentRecord[]
>;

/**
 * Case 01 — Mara Ellis (Human).
 */
export const MARA_CASE: CaseAuthoringRecord = {
  caseId: 'case-mara',
  subjectId: 'mara',
  displayName: 'Mara Ellis',
  groundTruth: 'human',
  portrait: {
    portraitKey: 'mara',
    fallbackAssetPath: 'characters/mara/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 215,
    pitchVarianceHz: 28,
    cadenceMs: 52,
  },
  introduction: MARA_INTRO,
  documents: rawDocumentsBySubject.mara,
  genericResponses: MARA_GENERIC_RESPONSES,
  contextualInquiries: MARA_CONTEXTUAL_INQUIRIES,
  authoredConfrontations: MARA_CONFRONTATIONS,
  fallbackConfrontations: {
    responses: [
      {
        sequenceId: 'mara.fallback.1',
        lines: [
          {
            lineId: 'mara.fallback.1.1',
            speaker: 'mara',
            text: 'I’m not sure what you’re asking.',
            expression: 'neutral',
          },
        ],
      },
      {
        sequenceId: 'mara.fallback.2',
        lines: [
          {
            lineId: 'mara.fallback.2.1',
            speaker: 'mara',
            text: 'What does one have to do with the other?',
            expression: 'irritated',
          },
        ],
      },
      {
        sequenceId: 'mara.fallback.3',
        lines: [
          {
            lineId: 'mara.fallback.3.1',
            speaker: 'mara',
            text: 'Officer, I really don’t understand what you’re getting at.',
            expression: 'irritated',
          },
        ],
      },
    ],
  },
  verdictReactions: {
    approved: {
      verdict: 'approved',
      sequence: {
        sequenceId: 'mara.verdict.approved',
        lines: [
          {
            lineId: 'mara.verdict.approved.1',
            speaker: 'mara',
            text: 'Finally. Thank you.',
            expression: 'relieved',
          },
        ],
      },
    },
    terminated: {
      verdict: 'terminated',
      sequence: {
        sequenceId: 'mara.verdict.terminated',
        lines: [
          {
            lineId: 'mara.verdict.terminated.1',
            speaker: 'mara',
            text: 'What? No. There must be a mistake. You have my records right there.',
            expression: 'shocked',
          },
        ],
      },
    },
  },
};

export { MARA_CASE as MARA_FOUNDATION_CASE };
