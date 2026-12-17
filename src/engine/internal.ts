import type {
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
}

export interface EngineState {
  readonly snapshot: GameplayStateSnapshot;
  readonly activeDialogue: ActiveDialogueInternal | null;
  readonly audioEvents: readonly KeyedAudioEvent[];
  readonly nextCounter: number;
}

export interface EngineCatalog {
  readonly cases: readonly CaseAuthoringRecord[];
  readonly getDocumentsForSubject: (subjectId: SubjectId) => readonly import('../contracts').DocumentView[];
}
