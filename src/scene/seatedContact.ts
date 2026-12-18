import type { CharacterSpriteState, SubjectId } from '../contracts';
import type { MasterRect } from './assets';

type SeatedContactSpec = {
  readonly aboveDesk?: boolean;
  readonly edgeY: number;
  readonly shadows: readonly MasterRect[];
  readonly eyeMask: string;
  readonly armMask?: string;
  readonly aboveDeskArms?: readonly (readonly [number, number])[];
};

function contact(
  eyes: readonly [number, number, number, number],
  arms: readonly (readonly [number, number])[],
  opts?: {
    width?: number;
    left?: number;
    edgeY?: number;
    shadowY?: number;
    eyeRadius?: readonly [number, number];
    aboveDesk?: boolean;
    omitAboveMask?: boolean;
  },
): SeatedContactSpec {
  const [lx, ly, rx, ry] = eyes;
  const [erx, ery] = opts?.eyeRadius ?? [5.4, 3.4];
  const eye = (x: number, y: number) => `radial-gradient(ellipse ${erx}% ${ery}% at ${x}% ${y}%, #000 68%, transparent 100%)`;
  const width = opts?.width ?? 470;
  const left = opts?.left ?? 601;
  const shadowY = opts?.shadowY ?? 563;
  return {
    aboveDesk: opts?.aboveDesk ?? true,
    edgeY: opts?.edgeY ?? 548,
    eyeMask: `${eye(lx, ly)}, ${eye(rx, ry)}`,
    armMask: arms.map(([start, end]) => `linear-gradient(to right, transparent ${start - 1}%, #000 ${start}%, #000 ${end}%, transparent ${end + 1}%)`).join(', '),
    aboveDeskArms: opts?.omitAboveMask ? undefined : arms,
    shadows: arms.map(([start, end]) => [left + width * start / 100, shadowY, width * (end - start) / 100, 24]),
  };
}

export function buildAboveDeskClipPath(rect: MasterRect, edgeY: number, arms?: readonly (readonly [number, number])[]): string | undefined {
  if (!arms || arms.length === 0) return undefined;
  const edgePct = Math.max(0, Math.min(100, (100 * (edgeY - rect[1])) / rect[3]));
  const points: string[] = ['0% 0%', '100% 0%', `100% ${edgePct.toFixed(2)}%`];
  for (let i = arms.length - 1; i >= 0; i--) {
    const [start, end] = arms[i];
    points.push(`${end}% ${edgePct.toFixed(2)}%`, `${end}% 100%`, `${start}% 100%`, `${start}% ${edgePct.toFixed(2)}%`);
  }
  points.push(`0% ${edgePct.toFixed(2)}%`);
  return `polygon(${points.join(', ')})`;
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
  walter: contact([42.5, 27.5, 56.5, 25.2], [[22, 74]], { eyeRadius: [5.4, 3.6], omitAboveMask: true }),
  nora: contact([43.8, 30.0, 56.8, 29.2], [[11, 89]], { eyeRadius: [5.4, 3.4], omitAboveMask: true }),
  victor: contact([43.8, 25.5, 56.5, 25.5], [[12, 47], [54, 89]], { eyeRadius: [5.2, 3.2], omitAboveMask: true }),
  daniel: contact([44.5, 28.0, 56.5, 27.5], [[11, 38], [43, 79]], { shadowY: 552, eyeRadius: [5.2, 3.0], omitAboveMask: true }),
  adrian: contact([42.9, 24.9, 57.0, 24.9], [[12, 88]], { eyeRadius: [5.6, 3.4], omitAboveMask: true }),
  clara: contact([42.5, 25.0, 56.5, 24.0], [[14, 85]], { width: 452, left: 610, eyeRadius: [5.4, 3.4], omitAboveMask: true }),
  simon: contact([44.5, 28.8, 56.5, 27.5], [[0, 56], [59.5, 100]], { edgeY: 546, eyeRadius: [5.0, 3.2] }),
  rajiv: contact([44.0, 24.0, 56.6, 24.2], [[13, 87]], { eyeRadius: [5.6, 3.5], omitAboveMask: true }),
  hayes: contact([45.1, 22.0, 55.0, 22.2], [[6, 42.5], [57, 94]], { width: 464, left: 604, edgeY: 546, eyeRadius: [5.4, 3.4], omitAboveMask: true }),
};

export function getHayesDeskSlamContact(): SeatedContactSpec {
  return contact([45.1, 22.0, 55.0, 22.2], [[0, 42], [58, 100]], {
    width: 400,
    left: 636,
    edgeY: 546,
    shadowY: 566,
    omitAboveMask: true,
  });
}

export function getSeatedContact(subject: SubjectId, pose: CharacterSpriteState) {
  if (pose === 'entrance' || pose === 'departure' || pose === 'standing') return null;
  return contacts[subject];
}
