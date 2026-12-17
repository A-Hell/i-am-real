/**
 * Asset, coordinate system, sprite state, audio, and presentation acknowledgment contracts.
 * Coordinates map between the 1920x1080 logical UI stage and the 1672x941 master art composition.
 * Status: DRAFT — awaiting Head Agent and Codex review.
 */

import type { SubjectId, TransitionId, Verdict } from './ids';

export const STAGE_COORDINATES = {
  logicalWidth: 1920,
  logicalHeight: 1080,
  masterArtWidth: 1672,
  masterArtHeight: 941,
  deskBackEdgeY: 548,
  subjectCenterX: 836,
} as const;

export type CharacterExpressionBySubject = {
  mara: 'irritated' | 'relieved' | 'shocked';
  elias: 'uneasy' | 'relieved' | 'afraid';
  walter: 'amused' | 'annoyed' | 'furious';
  nora: 'confused' | 'relieved' | 'terrified';
  victor: 'stern' | 'approving' | 'panicked';
  daniel: 'uncomfortable' | 'relieved' | 'afraid';
  adrian: 'confused' | 'relieved' | 'fearful';
  clara: 'uneasy' | 'relieved' | 'desperate';
  simon: 'amused' | 'confrontational' | 'resigned';
  rajiv: 'bored' | 'relieved' | 'indignant';
  hayes: 'impatient' | 'alarmed' | 'stern';
};

export type SubjectExpressionId = CharacterExpressionBySubject[SubjectId];

export type CharacterSpriteState =
  | 'neutral'
  | 'blink'
  | 'entrance'
  | 'departure'
  | 'standing'
  | SubjectExpressionId;

export type DoorVisualState = 'closed' | 'ajar' | 'open';

export type DeskObjectId =
  | 'call-idle'
  | 'call-pressed'
  | 'handbook-closed'
  | 'notebook-closed'
  | 'pencil'
  | 'officer-id'
  | 'stamp-green'
  | 'stamp-red';

export type DeskOverlayId = 'handbook-open' | 'notebook-open';

export type DocumentSealId =
  | 'hra'
  | 'national-administration'
  | 'civil-registry'
  | 'verification'
  | 'continuity';

export type StampImpressionId = Verdict;

export type DocumentPortraitRef = {
  readonly subjectId: SubjectId;
  readonly assetPath: string;
};

export type AudioCueId =
  | 'ambience.electrical_hum'
  | 'ambience.ventilation'
  | 'ambience.fluorescent_buzz'
  | 'sfx.paper_pickup'
  | 'sfx.paper_rustle'
  | 'sfx.notebook_open'
  | 'sfx.page_turn'
  | 'sfx.pin_click'
  | 'sfx.stamp_pickup'
  | 'sfx.stamp_impact'
  | 'sfx.chair_scrape'
  | 'sfx.footsteps'
  | 'sfx.door_open'
  | 'sfx.door_close'
  | 'music.opening_broadcast'
  | 'music.self_discovery'
  | 'music.ending_credits';

export interface ChatterAudioProfile {
  readonly basePitchHz: number;
  readonly pitchVarianceHz: number;
  readonly cadenceMs: number;
}

export type PresentationAckKind =
  | 'subject_entrance_complete'
  | 'subject_departure_complete'
  | 'stamp_impact_complete'
  | 'hidden_ending_sequence_complete';

export interface PendingTransitionCue {
  readonly transitionId: TransitionId;
  readonly kind: PresentationAckKind;
  readonly subjectId: SubjectId | null;
}
