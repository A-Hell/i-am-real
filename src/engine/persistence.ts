import {
  MAX_SUPPLEMENTARY_INQUIRIES,
  SUBJECT_IDS,
  type JournalEntry,
  type SessionId,
  type SubjectId,
  type Verdict,
  type VerdictHistoryEntry,
} from '../contracts';
import { INITIAL_JOURNAL_ENTRIES } from '../data/mara';
import type { EngineCatalog, EngineState } from './internal';

export interface SavedShiftPayload {
  readonly version: 1;
  readonly caseIndex: number;
  readonly verdictHistory: readonly VerdictHistoryEntry[];
  readonly journal: readonly JournalEntry[];
}

const VALID_SUBJECT_SET: ReadonlySet<string> = new Set(SUBJECT_IDS);
const VALID_VERDICTS: ReadonlySet<string> = new Set<Verdict>(['approved', 'terminated']);

function isTerminalOrUnstarted(phase: EngineState['snapshot']['phase']): boolean {
  return (
    phase === 'session_init' ||
    phase === 'hidden_ending_dialogue' ||
    phase === 'hidden_ending_finale' ||
    phase === 'ending_credits' ||
    phase === 'shift_complete'
  );
}

/**
 * Extracts a minimal, serializable save payload once the player has progressed
 * past Case 0 (first subject). Returns null on Case 0 or terminal phases.
 */
export function extractSavedShift(
  state: EngineState,
  catalog: EngineCatalog,
): SavedShiftPayload | null {
  const { phase, caseIndex, verdictHistory, journal } = state.snapshot;
  if (isTerminalOrUnstarted(phase)) return null;
  if (caseIndex < 1 || caseIndex >= catalog.cases.length) return null;
  return {
    version: 1,
    caseIndex,
    verdictHistory: [...verdictHistory],
    journal: [...journal],
  };
}

function sanitizeVerdictHistory(
  raw: unknown,
  caseIndex: number,
): readonly VerdictHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<SubjectId>();
  const cleaned: VerdictHistoryEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const subjectId = (item as { subjectId?: unknown }).subjectId;
    const verdict = (item as { verdict?: unknown }).verdict;
    if (
      typeof subjectId === 'string' &&
      VALID_SUBJECT_SET.has(subjectId) &&
      typeof verdict === 'string' &&
      VALID_VERDICTS.has(verdict) &&
      !seen.has(subjectId as SubjectId)
    ) {
      seen.add(subjectId as SubjectId);
      cleaned.push({ subjectId: subjectId as SubjectId, verdict: verdict as Verdict });
    }
    if (cleaned.length >= caseIndex) break;
  }
  return cleaned;
}

function sanitizeJournal(raw: unknown): readonly JournalEntry[] {
  if (!Array.isArray(raw) || raw.length === 0) return INITIAL_JOURNAL_ENTRIES;
  const cleaned: JournalEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Partial<JournalEntry>;
    if (
      typeof entry.entryId === 'string' &&
      typeof entry.heading === 'string' &&
      typeof entry.body === 'string'
    ) {
      cleaned.push({
        entryId: entry.entryId,
        heading: entry.heading,
        body: entry.body,
      });
    }
  }
  return cleaned.length > 0 ? cleaned : INITIAL_JOURNAL_ENTRIES;
}

/**
 * Hydrates a saved shift into a fresh session positioned directly at
 * `awaiting_introduction` for the saved subject, with refreshed 5/5 inquiries
 * and cleared case-local investigation state.
 */
export function hydrateSavedShiftState(
  state: EngineState,
  payload: SavedShiftPayload,
  catalog: EngineCatalog,
): EngineState | null {
  if (!payload || payload.version !== 1) return null;
  if (!Number.isInteger(payload.caseIndex)) return null;
  if (payload.caseIndex < 1 || payload.caseIndex >= catalog.cases.length) return null;

  const targetCase = catalog.cases[payload.caseIndex];
  if (!targetCase) return null;

  const nextCounter = state.nextCounter + 10;
  const sessionId = `sess_${nextCounter}` as SessionId;

  return {
    ...state,
    snapshot: {
      sessionId,
      phase: 'awaiting_introduction',
      caseIndex: payload.caseIndex,
      currentSubjectId: targetCase.subjectId,
      inquiriesRemaining: MAX_SUPPLEMENTARY_INQUIRIES,
      answeredQuestionIds: [],
      testimony: [],
      journal: sanitizeJournal(payload.journal),
      activePinIds: [],
      confrontedPairKeys: [],
      committedVerdict: null,
      stampImpressionVisible: false,
      verdictHistory: sanitizeVerdictHistory(payload.verdictHistory, payload.caseIndex),
      pendingTransition: null,
      activeCharacterState: 'neutral',
      doorState: 'closed',
      endingTriggered: false,
    },
    activeDialogue: null,
    endingRoute: null,
    fallbackConfrontationIndex: 0,
    audioEvents: [],
    nextCounter,
  };
}
