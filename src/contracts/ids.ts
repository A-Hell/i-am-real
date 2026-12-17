/**
 * Canonical identifiers and shared constants for "I am real."
 * Status: REVISED DRAFT — awaiting final Head Agent and Codex review.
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
 * Reconciled 10-question standardized bank from GDD §§12 & 27.
 */
export const GENERIC_QUESTION_IDS = [
  'generic.identity.residence',
  'generic.identity.household',
  'generic.identity.occupation',
  'generic.identity.reason_for_visit',
  'generic.memory.childhood',
  'generic.memory.first_day_work',
  'generic.memory.android_encounter',
  'generic.history.education',
  'generic.history.previous_occupation',
  'generic.history.previous_residence',
] as const;

export type GenericQuestionId = (typeof GENERIC_QUESTION_IDS)[number];

export type ContextualQuestionId = `${SubjectId}.ctx.${string}`;

export type QuestionId = GenericQuestionId | ContextualQuestionId;

/**
 * Opaque, engine-owned stable evidence identifier.
 * Allowed characters: [a-z0-9._-] (never contains "::" so UnorderedPairKey is collision-safe).
 */
export type EvidenceId = `ev.${string}`;

/**
 * Stable, persistent row identifier for repeatable document tables.
 */
export type DocumentRowId = `row.${string}`;

/**
 * Stable identifier for a spoken/recorded testimony statement.
 */
export type TestimonyId = `${SubjectId}.testimony.${string}`;

/**
 * Stable identifier for a document record (e.g. "mara-hra", "hayes-continuity").
 */
export type DocumentRecordId = `${SubjectId}-${string}`;

/**
 * Stable identifier for a document field or table column.
 */
export type DocumentFieldId = string;

/**
 * Collision-safe canonical key for an unordered evidence pair: `${minEvidenceId}::${maxEvidenceId}`.
 */
export type UnorderedPairKey = `${EvidenceId}::${EvidenceId}`;

/**
 * Session-scoped unique identifiers for command/ack freshness.
 */
export type SessionId = `sess_${string}`;
export type PlaybackInstanceId = `pb_${string}`;
export type DialogueLineId = string;
export type TransitionId = `tr_${string}`;
export type AudioEventId = `aud_${string}`;

export type EndingRoute = 'normal_shift_complete' | 'project_continuity';
