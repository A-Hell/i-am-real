/// <reference types="vite/client" />

import characterManifest from '../../docs/art-reference/characters-manifest.json';
import deskPlacement from '../../docs/art-reference/desk-placement.json';
import type { CharacterSpriteState, DeskObjectId, DoorVisualState, SubjectId } from '../contracts';

type AssetSources = readonly string[];
export type MasterRect = readonly [x: number, y: number, width: number, height: number];
type CharacterFrame = CharacterSpriteState | 'blink';

const characters: Record<SubjectId, {
  states: Partial<Record<CharacterFrame, { path: string }>>;
}> = characterManifest.characters;

const root = `${import.meta.env.BASE_URL}assets/`;
const url = (path: string) => `${root}${path}`;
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
  const { pixelXYWH, path } = deskPlacement.objects[id];
  const [x, y, width, height] = pixelXYWH;
  const rect: MasterRect = [x, y, width, height];
  const sources = id === 'call-pressed' ? [url(path), url(deskPlacement.objects['call-idle'].path)] : [url(path)];
  return { rect, sources };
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

// A later blink layer can clip this separately over the mounted base sprite.
export function resolveBlink(subjectId: SubjectId): string | null {
  const frame = characters[subjectId].states.blink;
  return frame ? url(frame.path) : null;
}
