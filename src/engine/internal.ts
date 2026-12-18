import type {
  EndingRoute,
  KeyedAudioEvent,
  PlaybackInstanceId,
  SubjectId,
  TestimonyEntry,
} from '../contracts';
import type {
  CaseAuthoringRecord,
  DialogueSequence,
  GameplayStateSnapshot,
} from '../contracts/authoring';

export interface ActiveDialogueInternal {
  readonly playbackInstanceId: PlaybackInstanceId;
  readonly sequence: DialogueSequence;
  readonly lineIndex: number;
  readonly isReplay: boolean;
  readonly pendingTestimony: TestimonyEntry | null;
  readonly clearPinsOnComplete: boolean;
}

export interface EngineState {
  readonly snapshot: GameplayStateSnapshot;
  readonly activeDialogue: ActiveDialogueInternal | null;
  readonly endingRoute: EndingRoute | null;
  readonly fallbackConfrontationIndex: number;
  readonly audioEvents: readonly KeyedAudioEvent[];
  readonly nextCounter: number;
}

export interface EngineCatalog {
  readonly cases: readonly CaseAuthoringRecord[];
  readonly getDocumentsForSubject: (subjectId: SubjectId) => readonly import('../contracts').DocumentView[];
}
