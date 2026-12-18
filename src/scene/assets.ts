/// <reference types="vite/client" />

import characterManifest from '../../docs/art-reference/characters-manifest.json';
import deskPlacement from '../../docs/art-reference/desk-placement.json';
import { SUBJECT_IDS } from '../contracts';
import type { CharacterSpriteState, DeskObjectId, DeskOverlayId, DocumentSealId, DoorVisualState, SubjectId } from '../contracts';

type AssetSources = readonly string[];
export type MasterRect = readonly [x: number, y: number, width: number, height: number];
type CharacterFrame = CharacterSpriteState | 'blink' | 'desk-slam';

const characters: Record<SubjectId, {
  states: Partial<Record<CharacterFrame, { path: string }>>;
}> = characterManifest.characters;

const root = `${import.meta.env.BASE_URL}assets/`;
export const assetUrl = (path: string) => `${root}${path}`;
const url = assetUrl;
const environment = (name: string) => url(`environment/${name}.png`);

const environmentLayers = {
  room: environment('room'),
  chair: environment('chair'),
  desk: environment('desk'),
} as const;

export function resolveEnvironment(layer: keyof typeof environmentLayers): AssetSources {
  return [environmentLayers[layer]];
}

export function resolveDoor(state: DoorVisualState): AssetSources {
  const closed = environment('door-closed');
  return state === 'open' ? [environment('door-open'), closed] : [closed];
}

export function resolveDeskObject(id: DeskObjectId) {
  const { path } = deskPlacement.objects[id];
  return id === 'call-pressed' ? [url(path), url(deskPlacement.objects['call-idle'].path)] : [url(path)];
}

export function resolveDeskOverlay(id: DeskOverlayId) {
  if (id === 'notebook-open') {
    return url('overlays/notebook-open-unruled.png');
  }
  return url(deskPlacement.overlays[id].path);
}

export const documentSlot = deskPlacement.documentSlot.normalized_xywh;

export function resolveDocumentSeal(id: DocumentSealId) {
  return url(`documents/seals/${id}.png`);
}

export function resolveDocumentPortrait(key: string | null): string | null {
  return key && SUBJECT_IDS.some(id => id === key) ? url(`portraits/${key}-id.png`) : null;
}

export function resolveVerdictSeal(verdict: import('../contracts').Verdict): string {
  return url(`documents/seals/${verdict}.png`);
}

export function resolveCharacter(subjectId: SubjectId, requestedPose: CharacterSpriteState) {
  const frames = characters[subjectId].states;
  const pose = frames[requestedPose] ? requestedPose : 'neutral';
  // Keep the neutral fallback separate so it receives seated geometry if a moving frame fails.
  const primary = frames[pose];
  return {
    pose,
    primary: primary ? url(primary.path) : null,
    neutral: frames.neutral ? url(frames.neutral.path) : null,
  };
}

export function resolveBlink(subjectId: SubjectId): string | null {
  const frame = characters[subjectId].states.blink;
  return frame ? url(frame.path) : null;
}

export function resolveHayesDeskSlam(): string | null {
  const frame = characters.hayes.states['desk-slam'];
  return frame ? url(frame.path) : null;
}

export function resolveExpressionSources(subjectId: SubjectId): AssetSources {
  return Object.entries(characters[subjectId].states)
    .filter(([pose]) => pose !== 'standing' && pose !== 'desk-slam')
    .map(([, frame]) => url(frame.path));
}

const spriteDecodes = new Map<string, Promise<void>>();

export function decodeSprite(src: string): Promise<void> {
  const cached = spriteDecodes.get(src);
  if (cached) return cached;
  const image = new Image();
  image.src = src;
  const decoded = image.decode().catch(error => {
    spriteDecodes.delete(src);
    throw error;
  });
  spriteDecodes.set(src, decoded);
  return decoded;
}
