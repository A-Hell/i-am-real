import type { GamePhase, GameViewProjection, SessionId, SubjectId } from '../contracts';

export interface SubjectTimeEntry {
  readonly subjectId: SubjectId;
  readonly subjectName: string;
  readonly durationMs: number;
}

export interface ShiftTimingSummary {
  readonly totalShiftMs: number | null;
  readonly averageSubjectMs: number | null;
  readonly longestSubject: SubjectTimeEntry | null;
  readonly shortestSubject: SubjectTimeEntry | null;
  readonly completedCount: number;
}

export interface ShiftTimingSnapshot {
  readonly elapsedShiftMs: number;
  readonly completedSubjects: readonly SubjectTimeEntry[];
}

interface ActiveSubjectTimer {
  subjectId: SubjectId;
  subjectName: string;
  startedAtMs: number;
}

interface SessionTimerState {
  sessionId: SessionId;
  carriedShiftMs: number;
  shiftStartedAtMs: number | null;
  shiftEndedAtMs: number | null;
  activeSubject: ActiveSubjectTimer | null;
  completedSubjects: Map<SubjectId, SubjectTimeEntry>;
}

const SCREENING_PHASES: ReadonlySet<GamePhase> = new Set([
  'subject_arriving',
  'awaiting_introduction',
  'introduction',
  'investigation',
  'dialogue_delivery',
]);

const VERDICT_OR_DEPART_PHASES: ReadonlySet<GamePhase> = new Set([
  'verdict_committed',
  'awaiting_verdict_close',
  'subject_reaction',
  'subject_departing',
]);

const TERMINAL_PHASES: ReadonlySet<GamePhase> = new Set([
  'hidden_ending_dialogue',
  'hidden_ending_finale',
  'ending_credits',
  'shift_complete',
]);

let state: SessionTimerState | null = null;

function ensureSession(sessionId: SessionId): SessionTimerState {
  if (!state || state.sessionId !== sessionId) {
    state = {
      sessionId,
      carriedShiftMs: 0,
      shiftStartedAtMs: null,
      shiftEndedAtMs: null,
      activeSubject: null,
      completedSubjects: new Map(),
    };
  }
  return state;
}

function finalizeActiveSubject(session: SessionTimerState, now: number): void {
  const active = session.activeSubject;
  if (!active) return;
  const elapsed = Math.max(0, now - active.startedAtMs);
  const existing = session.completedSubjects.get(active.subjectId);
  session.completedSubjects.set(active.subjectId, {
    subjectId: active.subjectId,
    subjectName: active.subjectName,
    durationMs: (existing?.durationMs ?? 0) + elapsed,
  });
  session.activeSubject = null;
}

/**
 * Synchronizes wall-clock shift & per-subject timing from the authoritative
 * read-only gameplay projection without displaying any in-game timer.
 */
export function syncShiftTimer(view: GameViewProjection, roomReady: boolean, now = Date.now()): void {
  const session = ensureSession(view.sessionId);
  const { phase, presentation } = view;

  if (phase === 'session_init') return;

  // Start the shift clock as soon as the player is actively in the screening room.
  if (session.shiftStartedAtMs === null && roomReady && !TERMINAL_PHASES.has(phase)) {
    session.shiftStartedAtMs = now;
  }

  // Track active subject screening time.
  const subjectId = presentation.subjectId;
  const subjectName = presentation.subjectDisplayName ?? subjectId ?? 'Subject';

  if (SCREENING_PHASES.has(phase) && subjectId) {
    if (session.shiftStartedAtMs === null) {
      session.shiftStartedAtMs = now;
    }
    if (!session.activeSubject) {
      session.activeSubject = { subjectId, subjectName, startedAtMs: now };
    } else if (session.activeSubject.subjectId !== subjectId) {
      finalizeActiveSubject(session, now);
      session.activeSubject = { subjectId, subjectName, startedAtMs: now };
    }
    return;
  }

  // Stop timing the current subject once a verdict is applied or they depart.
  if (VERDICT_OR_DEPART_PHASES.has(phase) || phase === 'awaiting_call') {
    finalizeActiveSubject(session, now);
    return;
  }

  // Freeze total shift clock upon entering the ending sequence.
  if (TERMINAL_PHASES.has(phase)) {
    finalizeActiveSubject(session, now);
    if (session.shiftStartedAtMs !== null && session.shiftEndedAtMs === null) {
      session.shiftEndedAtMs = now;
    }
  }
}

export function getShiftTimingSummary(sessionId: SessionId): ShiftTimingSummary {
  if (!state || state.sessionId !== sessionId) {
    return {
      totalShiftMs: null,
      averageSubjectMs: null,
      longestSubject: null,
      shortestSubject: null,
      completedCount: 0,
    };
  }

  const entries = Array.from(state.completedSubjects.values());
  const activeElapsed =
    state.shiftStartedAtMs !== null
      ? Math.max(0, (state.shiftEndedAtMs ?? Date.now()) - state.shiftStartedAtMs)
      : 0;
  const totalShiftMs =
    state.shiftStartedAtMs !== null || state.carriedShiftMs > 0
      ? state.carriedShiftMs + activeElapsed
      : null;

  if (entries.length === 0) {
    return {
      totalShiftMs,
      averageSubjectMs: null,
      longestSubject: null,
      shortestSubject: null,
      completedCount: 0,
    };
  }

  let totalSubjectMs = 0;
  let longest = entries[0];
  let shortest = entries[0];
  for (const entry of entries) {
    totalSubjectMs += entry.durationMs;
    if (entry.durationMs > longest.durationMs) longest = entry;
    if (entry.durationMs < shortest.durationMs) shortest = entry;
  }

  return {
    totalShiftMs,
    averageSubjectMs: Math.round(totalSubjectMs / entries.length),
    longestSubject: longest,
    shortestSubject: shortest,
    completedCount: entries.length,
  };
}

export function formatShiftDuration(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '—';
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${seconds}s`;
}

export function exportShiftTimingSnapshot(sessionId: SessionId, now = Date.now()): ShiftTimingSnapshot {
  if (!state || state.sessionId !== sessionId) {
    return { elapsedShiftMs: 0, completedSubjects: [] };
  }
  const activeElapsed =
    state.shiftStartedAtMs !== null
      ? Math.max(0, (state.shiftEndedAtMs ?? now) - state.shiftStartedAtMs)
      : 0;
  return {
    elapsedShiftMs: state.carriedShiftMs + activeElapsed,
    completedSubjects: Array.from(state.completedSubjects.values()),
  };
}

export function restoreShiftTimingSnapshot(
  sessionId: SessionId,
  snapshot: ShiftTimingSnapshot | null | undefined,
): void {
  const completedSubjects = new Map<SubjectId, SubjectTimeEntry>();
  if (snapshot && Array.isArray(snapshot.completedSubjects)) {
    for (const entry of snapshot.completedSubjects) {
      if (
        entry &&
        typeof entry.subjectId === 'string' &&
        typeof entry.subjectName === 'string' &&
        typeof entry.durationMs === 'number' &&
        Number.isFinite(entry.durationMs)
      ) {
        completedSubjects.set(entry.subjectId, {
          subjectId: entry.subjectId,
          subjectName: entry.subjectName,
          durationMs: Math.max(0, entry.durationMs),
        });
      }
    }
  }
  state = {
    sessionId,
    carriedShiftMs:
      snapshot && typeof snapshot.elapsedShiftMs === 'number' && Number.isFinite(snapshot.elapsedShiftMs)
        ? Math.max(0, snapshot.elapsedShiftMs)
        : 0,
    shiftStartedAtMs: null,
    shiftEndedAtMs: null,
    activeSubject: null,
    completedSubjects,
  };
}
