import type { GameStoreAdapter } from '../contracts';
import type { SavedShiftPayload } from '../engine/persistence';
import { extractStoreSavedShift, restoreStoreFromSavedShift } from '../store/gameStore';
import {
  exportShiftTimingSnapshot,
  restoreShiftTimingSnapshot,
  type ShiftTimingSnapshot,
} from './shiftTimer';

const SAVE_STORAGE_KEY = 'iar_saved_shift_v1';

export interface StoredShiftRecord {
  readonly version: 1;
  readonly shift: SavedShiftPayload;
  readonly timing: ShiftTimingSnapshot;
}

export function loadSavedShift(): StoredShiftRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredShiftRecord>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !parsed.shift ||
      parsed.shift.version !== 1 ||
      !Number.isInteger(parsed.shift.caseIndex) ||
      parsed.shift.caseIndex < 1
    ) {
      return null;
    }
    return {
      version: 1,
      shift: parsed.shift,
      timing: parsed.timing ?? { elapsedShiftMs: 0, completedSubjects: [] },
    };
  } catch {
    return null;
  }
}

export function hasSavedShift(): boolean {
  return loadSavedShift() !== null;
}

export function clearSavedShift(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function persistShiftProgress(store: GameStoreAdapter): void {
  if (typeof window === 'undefined') return;
  const view = store.getView();
  if (
    view.phase === 'hidden_ending_dialogue' ||
    view.phase === 'hidden_ending_finale' ||
    view.phase === 'ending_credits' ||
    view.phase === 'shift_complete'
  ) {
    clearSavedShift();
    return;
  }
  const shift = extractStoreSavedShift(store);
  if (!shift) return;
  const record: StoredShiftRecord = {
    version: 1,
    shift,
    timing: exportShiftTimingSnapshot(view.sessionId),
  };
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore quota / privacy mode errors.
  }
}

export function continueSavedShift(store: GameStoreAdapter): boolean {
  const saved = loadSavedShift();
  if (!saved) return false;
  const ok = restoreStoreFromSavedShift(store, saved.shift);
  if (!ok) {
    clearSavedShift();
    return false;
  }
  const restoredSessionId = store.getView().sessionId;
  restoreShiftTimingSnapshot(restoredSessionId, saved.timing);
  return true;
}
