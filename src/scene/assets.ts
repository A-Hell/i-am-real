/// <reference types="vite/client" />

import characterManifest from '../../docs/art-reference/characters-manifest.json';
import deskPlacement from '../../docs/art-reference/desk-placement.json';
import { SUBJECT_IDS } from '../contracts';
import type { CharacterSpriteState, DeskObjectId, DeskOverlayId, DocumentSealId, DoorVisualState, SubjectId } from '../contracts';

import { assetUrl } from './runtimeAssets';
export { assetUrl } from './runtimeAssets';

type AssetSources = readonly string[];
export type MasterRect = readonly [x: number, y: number, width: number, height: number];
type CharacterFrame = CharacterSpriteState | 'blink' | 'desk-slam';

const characters: Record<SubjectId, {
  states: Partial<Record<CharacterFrame, { path: string }>>;
}> = characterManifest.characters;

const url = assetUrl;
const environment = (name: string) => url(`environment/${name}.webp`);

const environmentLayers = {
  room: 'room',
  chair: 'chair',
  desk: 'desk',
} as const;

export function resolveEnvironment(layer: keyof typeof environmentLayers): AssetSources {
  return [environment(environmentLayers[layer])];
}

export function resolveDoor(state: DoorVisualState): AssetSources {
  const closed = environment('door-closed');
  return state === 'open' ? [environment('door-open'), closed] : [closed];
}

export function resolveDeskObject(id: DeskObjectId) {
  const { path } = deskPlacement.objects[id];
  return id === 'call-pressed' ? [url(path), url(deskPlacement.objects['call-idle'].path)] : [url(path)];
}

const overlays = { ...deskPlacement.overlays, 'notebook-open': { path: 'overlays/notebook-open-unruled.webp' } };

export function resolveDeskOverlay(id: DeskOverlayId) {
  return url(overlays[id].path);
}

export const documentSlot = deskPlacement.documentSlot.normalized_xywh;

export function resolveDocumentSeal(id: DocumentSealId) {
  return url(`documents/seals/${id}.webp`);
}

export function resolveDocumentPortrait(key: string | null): string | null {
  return key && SUBJECT_IDS.some(id => id === key) ? url(portraitPath(key as SubjectId)) : null;
}

export function resolveVerdictSeal(verdict: import('../contracts').Verdict): string {
  return url(`documents/seals/${verdict}.webp`);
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

const sealIds = ['hra', 'national-administration', 'civil-registry', 'verification', 'continuity', 'approved', 'terminated'] as const;
export const deskAndRoomPaths = [
  ...[...Object.values(environmentLayers), 'door-open', 'door-closed'].map(name => `environment/${name}.webp`),
  ...Object.values(deskPlacement.objects).map(({ path }) => path),
  ...Object.values(overlays).map(({ path }) => path),
  ...sealIds.map(id => `documents/seals/${id}.webp`),
];
export const subjectArtPaths = (id: SubjectId) => Object.values(characters[id].states).map(frame => frame.path);
export const portraitPath = (id: SubjectId) => `portraits/${id}-id.webp`;
export const documentPaperPath = 'documents/aged-paper.webp';
export const endingTitlePath = 'branding/ending-title.svg';

const spriteDecodes = new Map<string, Promise<HTMLImageElement>>();
const pinnedSprites = new Map<string, Promise<HTMLImageElement>>();
const spriteLimit = 28;

export function loadSprite(src: string, pin = false): Promise<HTMLImageElement> {
  const pinned = pinnedSprites.get(src);
  if (pinned) return pinned;
  let task = spriteDecodes.get(src);
  if (!task) {
    const image = new Image();
    image.src = src;
    task = image.decode().then(() => image).catch(error => {
      spriteDecodes.delete(src);
      pinnedSprites.delete(src);
      throw error;
    });
  }
  spriteDecodes.delete(src);
  if (pin) pinnedSprites.set(src, task);
  else {
    spriteDecodes.set(src, task);
    const oldest = spriteDecodes.keys().next().value;
    if (spriteDecodes.size > spriteLimit && oldest) spriteDecodes.delete(oldest);
  }
  return task;
}

export async function decodeSprite(src: string) {
  await loadSprite(src);
}
