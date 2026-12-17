/**
 * Asset, coordinate system, sprite state, audio, and presentation acknowledgment contracts.
 * Status: REVISED DRAFT — awaiting final Head Agent and Codex review.
 */

import type { AudioEventId, SubjectId, TransitionId, Verdict } from './ids';

/**
 * Logical UI stage is 1920x1080; master art is 1672x941.
 * Presentation fits the 1672x941 master uniformly (contain) inside 1920x1080
 * and applies the resulting scale + centered offset to both artwork and hitboxes.
 */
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

/**
 * Valid full-body/seated sprite states per subject.
 * Blink is a local eye-region overlay, not a full-body state swap.
 * Standing is valid only for Hayes.
 */
export type CharacterSpriteStateFor<S extends SubjectId> =
  | 'neutral'
  | 'entrance'
  | 'departure'
  | CharacterExpressionBySubject[S]
  | (S extends 'hayes' ? 'standing' : never);

export type CharacterSpriteState = CharacterSpriteStateFor<SubjectId>;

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

export interface DocumentPortraitSlot {
  readonly portraitKey: string | null;
  readonly fallbackAssetPath: string;
}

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

export interface KeyedAudioEvent {
  readonly eventId: AudioEventId;
  readonly cueId: AudioCueId;
}

export interface ChatterAudioProfile {
  readonly basePitchHz: number;
  readonly pitchVarianceHz: number;
  readonly cadenceMs: number;
}

export type PresentationAckKind =
  | 'subject_entrance_complete'
  | 'stamp_impact_complete'
  | 'subject_departure_complete'
  | 'hidden_finale_complete'
  | 'credits_complete';

export interface PendingTransitionCue {
  readonly transitionId: TransitionId;
  readonly kind: PresentationAckKind;
  readonly subjectId: SubjectId | null;
}
