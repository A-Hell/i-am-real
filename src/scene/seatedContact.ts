import type { CharacterSpriteState, SubjectId } from '../contracts';
import type { MasterRect } from './assets';

type SeatedContactSpec = {
  readonly edgeY: number;
  readonly shadows: readonly MasterRect[];
  readonly eyeMask: string;
};

const contacts: Partial<Record<SubjectId, SeatedContactSpec>> = {
  mara: {
    // The painted desk lip starts here through the width of Mara's sleeves.
    edgeY: 545,
    shadows: [
      [607, 542, 163, 18],
      [741, 544, 190, 21],
      [903, 542, 147, 18],
    ],
    eyeMask:
      'radial-gradient(ellipse 6.4% 4.5% at 45.2% 32.5%, #000 69%, transparent 100%), radial-gradient(ellipse 6.4% 4.5% at 58.8% 29.6%, #000 69%, transparent 100%)',
  },
  elias: {
    edgeY: 545,
    shadows: [
      [615, 542, 175, 19],
      [760, 544, 180, 21],
      [900, 542, 155, 19],
    ],
    eyeMask:
      'radial-gradient(ellipse 6.2% 4.4% at 43.4% 28.3%, #000 69%, transparent 100%), radial-gradient(ellipse 6.2% 4.4% at 60.1% 28.3%, #000 69%, transparent 100%)',
  },
};

export function getSeatedContact(subject: SubjectId, pose: CharacterSpriteState) {
  if (pose === 'entrance' || pose === 'departure' || pose === 'standing') return null;
  return contacts[subject] ?? null;
}
