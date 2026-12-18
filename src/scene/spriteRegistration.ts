import type { CharacterSpriteState, SubjectId } from '../contracts';
import type { MasterRect } from './assets';

type Correction = readonly [scale: number, x: number, y: number, brightness: number, saturation: number];

// Master-space offsets use a wrist-level anchor, so the approved seat and desk remain fixed.
const corrections: Partial<Record<SubjectId, Partial<Record<CharacterSpriteState | 'blink', Correction>>>> = {
  mara: {
    irritated: [1.025, 0, 0, .925, 1.12],
    relieved: [1.025, 1.2, 0, .925, 1.12],
    shocked: [1.024, .4, 0, .92, 1.11],
    blink: [1.013, .3, -1, .96, 1.08],
  },
  elias: {
    uneasy: [1.016, 2.2, -.5, .98, 1.18],
    relieved: [1.016, 2.2, -.5, .98, 1.18],
    afraid: [1.014, 2.3, -.5, .99, 1.16],
    blink: [1.012, 1.8, .4, 1.02, 1.11],
  },
  walter: {
    amused: [1.045, 2, 16.5, 1, 1],
    annoyed: [1.045, 2, 16.5, 1, 1],
    furious: [1.045, 2, 16.5, 1, 1],
    blink: [1.05, 4, 17.5, 1, 1],
  },
  nora: {
    confused: [1.1, -1.5, 19, 1, 1],
    relieved: [1.1, -1.5, 19, 1, 1],
    terrified: [1.1, -1.5, 19, 1, 1],
    blink: [1.1, -2.5, 21, 1, 1],
  },
  victor: {
    approving: [1.02, -1, 12, 1, 1],
    stern: [1.02, -1, 12, 1, 1],
    blink: [1.02, 0, 11, 1, 1],
  },
  daniel: {
    afraid: [0.975, -0.5, 13, 1, 1],
    relieved: [0.975, -0.5, 13, 1, 1],
    uncomfortable: [0.975, -0.5, 13, 1, 1],
    blink: [0.97, 1, 11.5, 1, 1],
  },
  adrian: {
    confused: [1, -3, 1.5, 1, 1],
    fearful: [1, -3, 1.5, 1, 1],
    relieved: [1.03, -0.5, 2.5, 1, 1],
    blink: [1.015, -0.5, 0.5, 1, 1],
  },
  clara: {
    desperate: [1.01, -1.5, 2, 1, 1],
    relieved: [1.01, -1.5, 2, 1, 1],
    uneasy: [1.01, -1.5, 2, 1, 1],
    blink: [1.025, 0, 0, 1, 1],
  },
  simon: {
    amused: [1, 0.5, 2.5, 1, 1],
    confrontational: [1, 0.5, 2.5, 1, 1],
    resigned: [1, 0.5, 2.5, 1, 1],
    blink: [1.015, 2.5, 2.5, 1, 1],
  },
  rajiv: {
    bored: [1.035, 0.5, 3, 1, 1],
    indignant: [1.035, 0, 3, 1, 1],
    relieved: [1.04, 1, 3.5, 1, 1],
    blink: [1.035, 2.5, 1, 1, 1],
  },
};

const mirrorDeparture = new Set<SubjectId>(['adrian', 'daniel', 'elias', 'hayes', 'nora', 'rajiv', 'victor', 'walter']);

export function registerSprite(subject: SubjectId, pose: CharacterSpriteState | 'blink', base: MasterRect) {
  const correction = corrections[subject]?.[pose];
  const mirror = pose === 'departure' && mirrorDeparture.has(subject);
  if (!correction) return { rect: base, mirror, filter: undefined };
  const [scale, dx, dy, brightness, saturation] = correction;
  const [x, y, width, height] = base;
  const rect: MasterRect = [x + dx - width * (scale - 1) / 2, y + dy - height * (scale - 1) * .92,
    width * scale, height * scale];
  const needsFilter = brightness !== 1 || saturation !== 1;
  const contrast = pose === 'blink' ? 1 : subject === 'mara' ? 1.02 : 1.015;
  return {
    rect,
    mirror,
    filter: needsFilter ? `brightness(${brightness}) contrast(${contrast}) saturate(${saturation})` : undefined,
  };
}
