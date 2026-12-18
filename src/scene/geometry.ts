import type { CSSProperties } from 'react';
import { STAGE_COORDINATES, type CharacterSpriteState, type SubjectId } from '../contracts';
import type { MasterRect } from './assets';

const { logicalWidth, logicalHeight, masterArtWidth, masterArtHeight, subjectCenterX, deskBackEdgeY } = STAGE_COORDINATES;
const masterScale = Math.min(logicalWidth / masterArtWidth, logicalHeight / masterArtHeight);

export const stageStyle: CSSProperties = { aspectRatio: `${logicalWidth} / ${logicalHeight}` };
export const masterStyle: CSSProperties = {
  width: `${100 * masterArtWidth * masterScale / logicalWidth}%`,
  height: `${100 * masterArtHeight * masterScale / logicalHeight}%`,
};

export function placeInMaster([x, y, width, height]: MasterRect): CSSProperties {
  return {
    left: `${100 * x / masterArtWidth}%`,
    top: `${100 * y / masterArtHeight}%`,
    width: `${100 * width / masterArtWidth}%`,
    height: `${100 * height / masterArtHeight}%`,
  };
}

export function subjectPlacement(pose: CharacterSpriteState | 'desk-slam', subjectId?: SubjectId): MasterRect {
  if (pose === 'entrance' || pose === 'departure') return [188, 113, 322, 483];
  if (pose === 'standing') return [subjectCenterX - 174, 77, 348, 522];
  if (pose === 'desk-slam') return [636, 62, 400, 400 * 1448 / 1086];
  if (subjectId === 'hayes') return [604, 115, 464, 464];
  const size = subjectId === 'clara' ? 452 : 470;
  return [subjectCenterX - size / 2, deskBackEdgeY + 36 - size, size, size];
}
