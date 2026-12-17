import type { CharacterSpriteState, SubjectId } from '../contracts';
import type { MasterRect } from './assets';

const maraContact: { edgeY: number; shadows: readonly MasterRect[] } = {
  // The painted desk lip starts here through the width of Mara's sleeves.
  edgeY: 545,
  shadows: [
    [607, 542, 163, 18],
    [741, 544, 190, 21],
    [903, 542, 147, 18],
  ],
};

export function getSeatedContact(subject: SubjectId, pose: CharacterSpriteState) {
  if (subject !== 'mara' || pose === 'entrance' || pose === 'departure' || pose === 'standing') return null;
  return maraContact;
}
