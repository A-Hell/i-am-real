import { createStore } from 'zustand/vanilla';
import type {
  CommandResult,
  GameCommand,
  GameStoreAdapter,
  GameViewProjection,
} from '../contracts';
import { CANONICAL_DOCUMENTS_BY_SUBJECT } from '../data/documents';
import { MARA_FOUNDATION_CASE } from '../data/mara';
import {
  applyEngineCommand,
  createInitialEngineState,
  projectGameView,
  type EngineCatalog,
  type EngineState,
} from '../engine';

const DEFAULT_CATALOG: EngineCatalog = {
  cases: [MARA_FOUNDATION_CASE],
  getDocumentsForSubject: (subjectId) => CANONICAL_DOCUMENTS_BY_SUBJECT[subjectId],
};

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

  return {
    getView,
    subscribe,
    dispatch,
  };
}

export const gameStore: GameStoreAdapter = createGameStore();
