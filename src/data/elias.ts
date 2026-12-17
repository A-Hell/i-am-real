import rawCaseDocuments from '../../docs/canon/case-documents.json';
import type {
  ContextualQuestionId,
  DocumentRecordId,
  EvidenceId,
  GenericQuestionId,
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
} from '../contracts/authoring';
import { makeEvidenceId, makeUnorderedPairKey } from './documents';

const ELIAS_INTRO: DialogueSequence = {
  sequenceId: 'elias.intro',
  lines: [
    {
      lineId: 'elias.intro.1',
      speaker: 'officer',
      text: 'Introduce yourself.',
    },
    {
      lineId: 'elias.intro.2',
      speaker: 'elias',
      text: 'Certainly. Elias Ward, 34 years old. I reside on Birch Avenue and work as an accountant at Mercer Financial Services. I am real.',
      expression: 'neutral',
    },
  ],
};

function makeEliasGeneric(
  questionId: GenericQuestionId,
  category: QuestionCategory,
  promptText: string,
  answerText: string,
  testimonySummary: string,
): [GenericQuestionId, AuthoredQuestionResponse] {
  const testimonyId: TestimonyId = `elias.testimony.${questionId}`;
  return [
    questionId,
    {
      questionId,
      category,
      promptText,
      inquiryCost: 1,
      allowsZeroBalance: false,
      sequence: {
        sequenceId: `elias.seq.${questionId}`,
        lines: [
          {
            lineId: `elias.${questionId}.1`,
            speaker: 'officer',
            text: promptText,
          },
          {
            lineId: `elias.${questionId}.2`,
            speaker: 'elias',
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

const ELIAS_GENERIC_RESPONSES: CaseAuthoringRecord['genericResponses'] = Object.fromEntries([
  makeEliasGeneric(
    'generic.identity.residence',
    'identity',
    'Where do you live?',
    '18 Birch Avenue.',
    'Lives at 18 Birch Avenue.',
  ),
  makeEliasGeneric(
    'generic.identity.household',
    'identity',
    'Who do you live with?',
    'I live alone. I prefer the quiet.',
    'Lives alone; says he prefers the quiet.',
  ),
  makeEliasGeneric(
    'generic.identity.occupation',
    'identity',
    'What do you do for a living?',
    'Accounting. Mostly financial reports and audits.',
    'Works in accounting doing financial reports and audits.',
  ),
  makeEliasGeneric(
    'generic.identity.reason_for_visit',
    'identity',
    'Why are you here?',
    'To comply with the Human Recognition Act, naturally.',
    'Says he is here to comply with the Human Recognition Act.',
  ),
  makeEliasGeneric(
    'generic.memory.childhood',
    'memory',
    'Where did you grow up?',
    'Eastbrook. Rather pleasant place, actually.',
    'Claims he grew up in Eastbrook.',
  ),
  makeEliasGeneric(
    'generic.memory.first_day_work',
    'memory',
    'Describe your first day at work.',
    'A considerable amount of paperwork. Not unlike this, I suppose.',
    'Recalls considerable paperwork on his first day at work.',
  ),
  makeEliasGeneric(
    'generic.memory.android_encounter',
    'memory',
    'Have you ever encountered an android?',
    'Not knowingly, officer.',
    'Says he has not knowingly encountered an android.',
  ),
  makeEliasGeneric(
    'generic.history.education',
    'history',
    'Where did you study?',
    'Eastbrook Secondary. I graduated in 2010.',
    'Claims he studied at Eastbrook Secondary and graduated in 2010.',
  ),
  makeEliasGeneric(
    'generic.history.previous_occupation',
    'history',
    'What was your previous occupation?',
    'Freelance bookkeeping. Nothing particularly interesting.',
    'Previously worked in freelance bookkeeping.',
  ),
  makeEliasGeneric(
    'generic.history.previous_residence',
    'history',
    'Where did you live before your current residence?',
    'A rented apartment near the city centre.',
    'Previously lived in a rented apartment near the city centre.',
  ),
]) as unknown as CaseAuthoringRecord['genericResponses'];

function makeEliasContextual(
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
      sequenceId: `elias.seq.${questionId}`,
      lines: [
        {
          lineId: `elias.${questionId}.1`,
          speaker: 'officer',
          text: promptText,
        },
        {
          lineId: `elias.${questionId}.2`,
          speaker: 'elias',
          text: answerText,
          expression: 'neutral',
        },
      ],
    },
    testimonyId,
    testimonySummary,
  };
}

const ELIAS_CONTEXTUAL_INQUIRIES: readonly ContextualInquiryDefinition[] = [
  makeEliasContextual(
    'elias.ctx.hra_residence_duration',
    'elias-hra',
    'How long have you lived at this address?',
    'Since 2022.',
    'elias.testimony.ctx.hra_residence_duration',
    'Says he has lived at 18 Birch Avenue since 2022.',
  ),
  makeEliasContextual(
    'elias.ctx.education_graduation',
    'elias-education',
    'When did you graduate?',
    '2010, if memory serves.',
    'elias.testimony.ctx.education_graduation',
    'Says he graduated in 2010, if memory serves.',
  ),
  makeEliasContextual(
    'elias.ctx.education_describe',
    'elias-education',
    'Describe your school.',
    'An old brick building. There was a courtyard where we spent our lunch breaks.',
    'elias.testimony.ctx.education_describe',
    'Describes his school as an old brick building with a courtyard for lunch breaks.',
  ),
  makeEliasContextual(
    'elias.ctx.municipal_last_visit',
    'elias-municipal',
    'When did you last visit your school?',
    'At graduation. I haven’t returned since.',
    'elias.testimony.ctx.municipal_last_visit',
    'Claims he last visited his school at graduation and has not returned since.',
  ),
  makeEliasContextual(
    'elias.ctx.employment_joined',
    'elias-employment',
    'When did you join the company?',
    'In 2022.',
    'elias.testimony.ctx.employment_joined',
    'Joined Mercer Financial Services in 2022.',
  ),
  makeEliasContextual(
    'elias.ctx.employment_enjoy',
    'elias-employment',
    'Do you enjoy your work?',
    'Numbers are predictable. People, considerably less so.',
    'elias.testimony.ctx.employment_enjoy',
    'Says numbers are predictable, while people are considerably less so.',
  ),
];

function makeEliasConfrontation(
  id: string,
  a: EvidenceId,
  b: EvidenceId,
  outcomeKind: ConfrontationOutcomeKind,
  replyText: string,
  expression: 'neutral' | 'uneasy' | 'relieved' | 'afraid',
  testimonySummary: string,
): AuthoredConfrontationRule {
  return {
    pairKey: makeUnorderedPairKey(a, b),
    outcomeKind,
    sequence: {
      sequenceId: `elias.conf.${id}`,
      lines: [
        {
          lineId: `elias.conf.${id}.1`,
          speaker: 'elias',
          text: replyText,
          expression,
        },
      ],
    },
    generatedTestimonyId: `elias.testimony.conf.${id}`,
    generatedTestimonySummary: testimonySummary,
  };
}

const evEastbrookRegistryStatus = makeEvidenceId('elias-municipal', 'row.1', 'status');
const evEastbrookRegistryInst = makeEvidenceId('elias-municipal', 'row.1', 'institution');
const evEliasGradCert = makeEvidenceId('elias-education', 'field', 'graduation');
const evEliasInstCert = makeEvidenceId('elias-education', 'field', 'institution');
const evEliasDescribeSchool = makeEvidenceId(
  'elias',
  'testimony',
  'elias.testimony.ctx.education_describe',
);
const evEliasGenericEdu = makeEvidenceId(
  'elias',
  'testimony',
  'elias.testimony.generic.history.education',
);
const evEliasCtxGrad = makeEvidenceId(
  'elias',
  'testimony',
  'elias.testimony.ctx.education_graduation',
);
const evEliasCtxJoined = makeEvidenceId(
  'elias',
  'testimony',
  'elias.testimony.ctx.employment_joined',
);
const evEliasResidence = makeEvidenceId(
  'elias',
  'testimony',
  'elias.testimony.generic.identity.residence',
);
const evEliasResidenceDuration = makeEvidenceId(
  'elias',
  'testimony',
  'elias.testimony.ctx.hra_residence_duration',
);
const evEliasPrevOcc = makeEvidenceId(
  'elias',
  'testimony',
  'elias.testimony.generic.history.previous_occupation',
);

const ELIAS_CONFRONTATIONS: readonly AuthoredConfrontationRule[] = [
  makeEliasConfrontation(
    'cert_graduation_vs_registry_status',
    evEliasGradCert,
    evEastbrookRegistryStatus,
    'discrepancy',
    'That’s peculiar. Perhaps there’s an administrative error. I can hardly be held responsible for the accuracy of government records.',
    'uneasy',
    'Suggested an administrative error when confronted with Eastbrook Secondary closing in 1998.',
  ),
  makeEliasConfrontation(
    'cert_institution_vs_registry_status',
    evEliasInstCert,
    evEastbrookRegistryStatus,
    'discrepancy',
    'That’s peculiar. Perhaps there’s an administrative error. I can hardly be held responsible for the accuracy of government records.',
    'uneasy',
    'Suggested an administrative error regarding Eastbrook Secondary School’s closure record.',
  ),
  makeEliasConfrontation(
    'school_memory_vs_registry_status',
    evEliasDescribeSchool,
    evEastbrookRegistryStatus,
    'discrepancy',
    'I remember the building quite clearly. I… perhaps I’m mistaken about the dates.',
    'uneasy',
    'Maintained he remembers the brick building and courtyard clearly, suggesting he mistook the dates.',
  ),
  makeEliasConfrontation(
    'school_memory_vs_registry_institution',
    evEliasDescribeSchool,
    evEastbrookRegistryInst,
    'discrepancy',
    'I remember the building quite clearly. I… perhaps I’m mistaken about the dates.',
    'uneasy',
    'Maintained he remembers the school building clearly despite the municipal registry entry.',
  ),
  makeEliasConfrontation(
    'claimed_graduation_vs_closure',
    evEliasGenericEdu,
    evEastbrookRegistryStatus,
    'deflection',
    'Perhaps I’m remembering the name incorrectly.',
    'uneasy',
    'Suggested he might be remembering the name of the school incorrectly.',
  ),
  makeEliasConfrontation(
    'ctx_graduation_vs_demolition',
    evEliasCtxGrad,
    evEastbrookRegistryStatus,
    'discrepancy',
    'I don’t have an explanation for that, officer.',
    'afraid',
    'Admitted he has no explanation for claiming a 2010 graduation after the 1998 closure and 2000 demolition.',
  ),
  makeEliasConfrontation(
    'employment_testimony_vs_record',
    evEliasCtxJoined,
    makeEvidenceId('elias-employment', 'field', 'commencement'),
    'consistent',
    'Correct. I’ve been there since 2022.',
    'neutral',
    'Confirmed he joined Mercer Financial Services in 2022.',
  ),
  makeEliasConfrontation(
    'residence_testimony_vs_hra',
    evEliasResidence,
    makeEvidenceId('elias-hra', 'field', 'residence'),
    'consistent',
    'Yes. That’s correct.',
    'neutral',
    'Confirmed 18 Birch Avenue is his residence.',
  ),
  makeEliasConfrontation(
    'claimed_address_vs_duration',
    evEliasResidence,
    evEliasResidenceDuration,
    'consistent',
    'As I said, since 2022.',
    'neutral',
    'Confirmed he has lived at 18 Birch Avenue since 2022.',
  ),
  makeEliasConfrontation(
    'previous_freelance_vs_employment',
    evEliasPrevOcc,
    makeEvidenceId('elias-employment', 'field', 'commencement'),
    'consistent',
    'I took a permanent position in 2022.',
    'neutral',
    'Confirmed he moved from freelance bookkeeping to a permanent position in 2022.',
  ),
];

const rawDocumentsBySubject = rawCaseDocuments as unknown as Record<
  string,
  readonly CanonicalDocumentRecord[]
>;

/**
 * Case 02 — Elias Ward (Self-aware android).
 */
export const ELIAS_CASE: CaseAuthoringRecord = {
  caseId: 'case-elias',
  subjectId: 'elias',
  displayName: 'Elias Ward',
  groundTruth: 'android',
  portrait: {
    portraitKey: 'elias',
    fallbackAssetPath: 'characters/elias/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 145,
    pitchVarianceHz: 18,
    cadenceMs: 58,
  },
  introduction: ELIAS_INTRO,
  documents: rawDocumentsBySubject.elias,
  genericResponses: ELIAS_GENERIC_RESPONSES,
  contextualInquiries: ELIAS_CONTEXTUAL_INQUIRIES,
  authoredConfrontations: ELIAS_CONFRONTATIONS,
  fallbackConfrontations: {
    responses: [
      {
        sequenceId: 'elias.fallback.1',
        lines: [
          {
            lineId: 'elias.fallback.1.1',
            speaker: 'elias',
            text: 'I’m afraid I don’t follow.',
            expression: 'neutral',
          },
        ],
      },
      {
        sequenceId: 'elias.fallback.2',
        lines: [
          {
            lineId: 'elias.fallback.2.1',
            speaker: 'elias',
            text: 'Could you clarify the relevance?',
            expression: 'uneasy',
          },
        ],
      },
      {
        sequenceId: 'elias.fallback.3',
        lines: [
          {
            lineId: 'elias.fallback.3.1',
            speaker: 'elias',
            text: 'I believe we’re getting sidetracked, officer.',
            expression: 'uneasy',
          },
        ],
      },
    ],
  },
  verdictReactions: {
    approved: {
      verdict: 'approved',
      sequence: {
        sequenceId: 'elias.verdict.approved',
        lines: [
          {
            lineId: 'elias.verdict.approved.1',
            speaker: 'elias',
            text: 'Thank you, officer. I appreciate your discretion.',
            expression: 'relieved',
          },
        ],
      },
    },
    terminated: {
      verdict: 'terminated',
      sequence: {
        sequenceId: 'elias.verdict.terminated',
        lines: [
          {
            lineId: 'elias.verdict.terminated.1',
            speaker: 'elias',
            text: 'You’re making a mistake, officer. I have done nothing wrong.',
            expression: 'afraid',
          },
        ],
      },
    },
  },
};
