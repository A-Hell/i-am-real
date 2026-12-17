import type {
  KeyedAudioEvent,
  PlaybackInstanceId,
  SubjectId,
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
