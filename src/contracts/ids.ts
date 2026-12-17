/**
 * Canonical identifiers and shared constants for "I am real."
 * Status: DRAFT — awaiting Head Agent and Codex review.
 */

export const MAX_SUPPLEMENTARY_INQUIRIES = 5 as const;
export const MAX_ACTIVE_PINS = 2 as const;

export const SUBJECT_IDS = [
  'mara',
  'elias',
  'walter',
  'nora',
  'victor',
  'daniel',
  'adrian',
  'clara',
  'simon',
  'rajiv',
  'hayes',
] as const;

export type SubjectId = (typeof SUBJECT_IDS)[number];

export type SpeakerId = SubjectId | 'officer';

export type CaseId = `case-${SubjectId}`;

export type Verdict = 'approved' | 'terminated';

export type QuestionCategory = 'identity' | 'memory' | 'history';

/**
 * Standardized generic question identifiers (10 total across Identity, Memory, History).
 */
export type GenericQuestionId =
  | 'generic.identity.name_and_id'
  | 'generic.identity.residence'
  | 'generic.identity.occupation'
  | 'generic.memory.childhood'
  | 'generic.memory.family'
  | 'generic.memory.recent_routine'
  | 'generic.history.education'
  | 'generic.history.employment'
  | 'generic.history.relocation'
  | 'generic.history.previous_screening';

/**
 * Contextual question identifiers attached to specific documents or subject moments.
 */
export type ContextualQuestionId = `${SubjectId}.ctx.${string}`;

export type QuestionId = GenericQuestionId | ContextualQuestionId;

/**
 * Stable identifier for a spoken/recorded testimony statement.
 * Derived from authored data rather than displayed text.
 */
export type TestimonyId = `${SubjectId}.testimony.${string}`;

/**
 * Stable identifier for a document record (e.g. "mara-hra", "hayes-continuity").
 */
export type DocumentRecordId = `${SubjectId}-${string}`;

/**
 * Stable identifier for a document field or repeatable table cell.
 */
export type DocumentFieldId = string;

/**
 * Stable canonical key for an unordered evidence pair: `${minId}::${maxId}`.
 */
export type UnorderedPairKey = `${string}::${string}`;

/**
 * Monotonic or unique identifier for a presentation transition awaiting acknowledgment.
 * Used to reject stale or duplicate acknowledgments.
 */
export type TransitionId = `tr_${string}`;

/**
 * Named narrative events and ending triggers.
 */
export type NarrativeEventId =
  | 'daniel.recognition'
  | 'victor.doubt'
  | 'simon.deflection'
  | 'hayes.project_continuity_trigger'
  | 'shift.normal_complete';

export type EndingRoute = 'normal_shift_complete' | 'project_continuity';
