import type { CharacterSpriteState, SubjectId } from '../contracts';
import type { MasterRect } from './assets';

type SeatedContactSpec = {
  readonly edgeY: number;
  readonly shadows: readonly MasterRect[];
  readonly eyeMask: string;
  readonly armMask?: string;
};

function contact(eyes: readonly [number, number, number, number], arms: readonly (readonly [number, number])[]): SeatedContactSpec {
  const [lx, ly, rx, ry] = eyes;
  const eye = (x: number, y: number) => `radial-gradient(ellipse 6.1% 3.9% at ${x}% ${y}%, #000 72%, transparent 100%)`;
  const width = 470;
  const left = 601;
  return {
    edgeY: 545,
    eyeMask: `${eye(lx, ly)}, ${eye(rx, ry)}`,
    // Leave the jacket or shirt midsection behind the desk, even on a full-width pose.
    armMask: arms.map(([start, end]) => `linear-gradient(to right, transparent ${start - 1}%, #000 ${start}%, #000 ${end}%, transparent ${end + 1}%)`).join(', '),
    shadows: arms.map(([start, end]) => [left + width * start / 100, 563, width * (end - start) / 100, 24]),
  };
}

const contacts: Record<SubjectId, SeatedContactSpec> = {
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
  walter: contact([44, 24, 57.5, 22], [[7, 49], [50, 94]]),
  nora: contact([45, 27.2, 58, 26.6], [[9, 92]]),
  victor: contact([43, 21.5, 57, 21.5], [[12, 47], [52, 89]]),
  daniel: contact([45, 21.2, 57, 21.3], [[5, 42], [57, 93]]),
  adrian: contact([44, 22.8, 56.8, 23.1], [[11, 50], [50, 88]]),
  clara: contact([42.4, 21, 55, 19.5], [[10, 46], [56, 90]]),
  simon: contact([43.5, 28, 56.5, 27.9], [[8, 47], [50, 94]]),
  rajiv: contact([44, 25, 57, 24.1], [[9, 46], [56, 92]]),
  hayes: contact([44.5, 20.7, 57.4, 20.7], [[10, 46], [54, 91]]),
};

export function getSeatedContact(subject: SubjectId, pose: CharacterSpriteState) {
  if (pose === 'entrance' || pose === 'departure' || pose === 'standing') return null;
  return contacts[subject];
}
