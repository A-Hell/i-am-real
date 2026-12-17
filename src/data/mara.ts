import type { JournalEntry } from '../contracts';
import type {
  CaseAuthoringRecord,
  DialogueSequence,
  GenericQuestionDefinition,
} from '../contracts/authoring';
import type { GenericQuestionId } from '../contracts';
import rawCaseDocuments from '../../docs/canon/case-documents.json';
import type { CanonicalDocumentRecord } from '../contracts/authoring';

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

function stubGenericResponses(): CaseAuthoringRecord['genericResponses'] {
  const placeholder = (questionId: GenericQuestionId, promptText: string) => ({
    questionId,
    category: 'identity' as const,
    promptText,
    inquiryCost: 1 as const,
    allowsZeroBalance: false,
    sequence: {
      sequenceId: `mara.stub.${questionId}`,
      lines: [
        {
          lineId: `mara.stub.${questionId}.1`,
          speaker: 'mara' as const,
          text: '[Inquiry response authored in PH02-A02.]',
          expression: 'neutral' as const,
        },
      ],
    },
    testimonyId: `mara.testimony.${questionId}` as const,
    testimonySummary: '[Pending PH02-A02 authoring]',
  });

  return Object.fromEntries(
    STANDARD_GENERIC_QUESTIONS.map((q) => [q.questionId, placeholder(q.questionId, q.promptText)]),
  ) as unknown as CaseAuthoringRecord['genericResponses'];
}

const rawDocumentsBySubject = rawCaseDocuments as unknown as Record<
  string,
  readonly CanonicalDocumentRecord[]
>;

/**
 * Initial playable case foundation for Case 01 (Mara Ellis).
 * Full inquiry banks, confrontations, and verdict reactions are authored in subsequent PH02 phases.
 */
export const MARA_FOUNDATION_CASE: CaseAuthoringRecord = {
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
  genericResponses: stubGenericResponses(),
  contextualInquiries: [],
  authoredConfrontations: [],
  fallbackConfrontations: { responses: [] },
  verdictReactions: {
    approved: {
      verdict: 'approved',
      sequence: {
        sequenceId: 'mara.verdict.approved',
        lines: [
          {
            lineId: 'mara.verdict.approved.1',
            speaker: 'mara',
            text: 'Thank you.',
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
            text: 'No—there has to be a mistake.',
            expression: 'shocked',
          },
        ],
      },
    },
  },
};
