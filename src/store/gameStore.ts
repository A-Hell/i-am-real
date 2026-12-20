import { createStore } from 'zustand/vanilla';
import type {
  CommandResult,
  GameCommand,
  GameStoreAdapter,
  GameViewProjection,
} from '../contracts';
import { CANONICAL_DOCUMENTS_BY_SUBJECT } from '../data/documents';
import { CAMPAIGN_CASES } from '../data/cases';
import {
  applyEngineCommand,
  createInitialEngineState,
  projectGameView,
  type EngineCatalog,
  type EngineState,
} from '../engine';
import {
  extractSavedShift,
  hydrateSavedShiftState,
  type SavedShiftPayload,
} from '../engine/persistence';

const DEFAULT_CATALOG: EngineCatalog = {
  cases: CAMPAIGN_CASES,
  getDocumentsForSubject: (subjectId) => CANONICAL_DOCUMENTS_BY_SUBJECT[subjectId],
};

type DevMutator = (transform: (engine: EngineState, catalog: EngineCatalog) => EngineState) => void;
const devMutators = new WeakMap<GameStoreAdapter, DevMutator>();
const saveInspectors = new WeakMap<GameStoreAdapter, () => SavedShiftPayload | null>();

export function applyDevStoreTransform(
  store: GameStoreAdapter,
  transform: (engine: EngineState, catalog: EngineCatalog) => EngineState,
): boolean {
  const mutator = devMutators.get(store);
  if (!mutator) {
    return false;
  }
  mutator(transform);
  return true;
}

export function extractStoreSavedShift(store: GameStoreAdapter): SavedShiftPayload | null {
  return saveInspectors.get(store)?.() ?? null;
}

export function restoreStoreFromSavedShift(
  store: GameStoreAdapter,
  payload: SavedShiftPayload,
): boolean {
  let restored = false;
  applyDevStoreTransform(store, (engine, catalog) => {
    const next = hydrateSavedShiftState(engine, payload, catalog);
    if (!next) return engine;
    restored = true;
    return next;
  });
  return restored;
}

export function resetStoreForNewShift(store: GameStoreAdapter): void {
  const view = store.getView();
  if (view.phase === 'session_init') {
    store.dispatch({ type: 'start_session' });
    return;
  }
  store.dispatch({ type: 'restart_session' });
}

interface InternalStoreState {
  readonly engine: EngineState;
  readonly view: GameViewProjection;
}

export function createGameStore(catalog: EngineCatalog = DEFAULT_CATALOG): GameStoreAdapter {
  const initialEngine = createInitialEngineState();
  const initialView = projectGameView(initialEngine, catalog);

  const zustandStore = createStore<InternalStoreState>(() => ({
    engine: initialEngine,
    view: initialView,
  }));

  const getView = (): GameViewProjection => zustandStore.getState().view;

  const subscribe = (listener: (view: GameViewProjection) => void): (() => void) => {
    let previousView = zustandStore.getState().view;
    return zustandStore.subscribe((nextState) => {
      if (nextState.view !== previousView) {
        previousView = nextState.view;
        listener(nextState.view);
      }
    });
  };

  const dispatch = (command: GameCommand): CommandResult => {
    const current = zustandStore.getState();
    const { state: nextEngine, result } = applyEngineCommand(current.engine, command, catalog);
    if (!result.accepted) {
      return result;
    }
    const nextView = projectGameView(nextEngine, catalog);
    zustandStore.setState({
      engine: nextEngine,
      view: nextView,
    });
    return result;
  };

  const adapter: GameStoreAdapter = {
    getView,
    subscribe,
    dispatch,
  };

  devMutators.set(adapter, (transform) => {
    const current = zustandStore.getState();
    const nextEngine = transform(current.engine, catalog);
    const nextView = projectGameView(nextEngine, catalog);
    zustandStore.setState({
      engine: nextEngine,
      view: nextView,
    });
  });

  saveInspectors.set(adapter, () => extractSavedShift(zustandStore.getState().engine, catalog));

  return adapter;
}

export const gameStore: GameStoreAdapter = createGameStore();
