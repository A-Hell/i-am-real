import rawCaseDocuments from '../../docs/canon/case-documents.json';
import type {
  CharacterSpriteState,
  ContextualQuestionId,
  DocumentRecordId,
  EndingRoute,
  EvidenceId,
  GenericQuestionId,
  QuestionCategory,
  SpeakerId,
  SubjectId,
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
  FallbackConfrontationSequence,
  NarrativeEventId,
} from '../contracts/authoring';
import { makeEvidenceId, makeUnorderedPairKey } from './documents';

const rawDocs = rawCaseDocuments as unknown as Record<string, readonly CanonicalDocumentRecord[]>;

export function rawDocumentsFor(subjectId: SubjectId): readonly CanonicalDocumentRecord[] {
  return rawDocs[subjectId];
}

export interface LineSpec {
  readonly speaker: SpeakerId;
  readonly text: string;
  readonly expression?: CharacterSpriteState;
  readonly pauseMs?: number;
}

export function makeDialogueSequence(
  sequenceId: string,
  lines: readonly LineSpec[],
  options?: {
    readonly narrativeEventId?: NarrativeEventId;
    readonly triggersEnding?: EndingRoute;
  },
): DialogueSequence {
  return {
    sequenceId,
    lines: lines.map((line, index) => ({
      lineId: `${sequenceId}.${index + 1}`,
      speaker: line.speaker,
      text: line.text,
      expression: line.expression,
      pauseMs: line.pauseMs,
    })),
    narrativeEventId: options?.narrativeEventId,
    triggersEnding: options?.triggersEnding,
  };
}

export function makeGenericEntry(
  subjectId: SubjectId,
  questionId: GenericQuestionId,
  category: QuestionCategory,
  promptText: string,
  answerOrLines: string | readonly LineSpec[],
  testimonySummary: string,
  options?: {
    readonly expression?: CharacterSpriteState;
    readonly narrativeEventId?: NarrativeEventId;
  },
): [GenericQuestionId, AuthoredQuestionResponse] {
  const sequenceId = `${subjectId}.seq.${questionId}`;
  const lines: readonly LineSpec[] =
    typeof answerOrLines === 'string'
      ? [
          { speaker: 'officer', text: promptText },
          {
            speaker: subjectId,
            text: answerOrLines,
            expression: options?.expression ?? 'neutral',
          },
        ]
      : answerOrLines;

  return [
    questionId,
    {
      questionId,
      category,
      promptText,
      inquiryCost: 1,
      allowsZeroBalance: false,
      sequence: makeDialogueSequence(sequenceId, lines, {
        narrativeEventId: options?.narrativeEventId,
      }),
      testimonyId: `${subjectId}.testimony.${questionId}`,
      testimonySummary,
    },
  ];
}

export function makeContextualEntry(
  subjectId: SubjectId,
  questionId: ContextualQuestionId,
  documentRecordId: DocumentRecordId,
  promptText: string,
  answerOrLines: string | readonly LineSpec[],
  testimonyId: TestimonyId,
  testimonySummary: string,
  options?: {
    readonly revealDelayMs?: number;
    readonly inquiryCost?: 0 | 1;
    readonly allowsZeroBalance?: boolean;
    readonly expression?: CharacterSpriteState;
    readonly narrativeEventId?: NarrativeEventId;
    readonly triggersEnding?: EndingRoute;
  },
): ContextualInquiryDefinition {
  const sequenceId = `${subjectId}.seq.${questionId}`;
  const lines: readonly LineSpec[] =
    typeof answerOrLines === 'string'
      ? [
          { speaker: 'officer', text: promptText },
          {
            speaker: subjectId,
            text: answerOrLines,
            expression: options?.expression ?? 'neutral',
          },
        ]
      : answerOrLines;

  return {
    questionId,
    documentRecordId,
    promptText,
    revealDelayMs: options?.revealDelayMs ?? 1000,
    inquiryCost: options?.inquiryCost ?? 1,
    allowsZeroBalance: options?.allowsZeroBalance ?? false,
    sequence: makeDialogueSequence(sequenceId, lines, {
      narrativeEventId: options?.narrativeEventId,
      triggersEnding: options?.triggersEnding,
    }),
    testimonyId,
    testimonySummary,
  };
}

export function makeConfrontationEntry(
  subjectId: SubjectId,
  id: string,
  a: EvidenceId,
  b: EvidenceId,
  outcomeKind: ConfrontationOutcomeKind,
  replyOrLines: string | readonly LineSpec[],
  expression: CharacterSpriteState,
  testimonySummary: string,
): AuthoredConfrontationRule {
  const sequenceId = `${subjectId}.conf.${id}`;
  const lines: readonly LineSpec[] =
    typeof replyOrLines === 'string'
      ? [{ speaker: subjectId, text: replyOrLines, expression }]
      : replyOrLines;

  return {
    pairKey: makeUnorderedPairKey(a, b),
    outcomeKind,
    sequence: makeDialogueSequence(sequenceId, lines),
    generatedTestimonyId: `${subjectId}.testimony.conf.${id}`,
    generatedTestimonySummary: testimonySummary,
  };
}

export function makeFallbacks(
  subjectId: SubjectId,
  lines: readonly string[],
  expression: CharacterSpriteState = 'neutral',
): FallbackConfrontationSequence {
  return {
    responses: lines.map((text, index) =>
      makeDialogueSequence(`${subjectId}.fallback.${index + 1}`, [
        { speaker: subjectId, text, expression },
      ]),
    ),
  };
}

export function makeVerdictReactions(
  subjectId: SubjectId,
  approvedText: string,
  approvedExpression: CharacterSpriteState,
  terminatedText: string,
  terminatedExpression: CharacterSpriteState,
): CaseAuthoringRecord['verdictReactions'] {
  return {
    approved: {
      verdict: 'approved',
      sequence: makeDialogueSequence(`${subjectId}.verdict.approved`, [
        { speaker: subjectId, text: approvedText, expression: approvedExpression },
      ]),
    },
    terminated: {
      verdict: 'terminated',
      sequence: makeDialogueSequence(`${subjectId}.verdict.terminated`, [
        { speaker: subjectId, text: terminatedText, expression: terminatedExpression },
      ]),
    },
  };
}

export function testimonyEv(subjectId: SubjectId, testimonyId: TestimonyId): EvidenceId {
  return makeEvidenceId(subjectId, 'testimony', testimonyId);
}
