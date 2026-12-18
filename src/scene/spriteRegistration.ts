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
    amused: [1.021, -.4, -1, .945, 1.05], annoyed: [1.021, -1.3, -1, .95, 1.06],
    furious: [1.021, .2, -1, .95, 1.06], blink: [1.021, -1.2, -1, .955, 1.05],
  },
  nora: {
    confused: [1.010, -.2, -.6, 1.012, 1.09], relieved: [1.010, -.2, -.6, 1.012, 1.09],
    terrified: [1.010, -.1, -.6, 1.012, 1.1], blink: [1.010, -.1, -.6, 1.006, 1.07],
  },
  victor: {
    stern: [1.010, 1.3, -.3, .977, 1], approving: [1.010, -.1, -.3, .977, 1],
    panicked: [1.012, .2, -.4, .97, 1.01], blink: [1.009, 0, -.3, .98, .99],
  },
  daniel: {
    afraid: [1.026, -1.5, -1.3, .992, 1.03], relieved: [1.026, -1, -1.4, .985, 1.02],
    uncomfortable: [1.026, -.9, -1.4, .985, 1.02], blink: [1.027, -1.2, -1.4, .99, 1.015],
  },
  adrian: {
    confused: [1.021, 2.6, -1, .952, 1.1], fearful: [1.023, 1.3, -1, .953, 1.11],
    relieved: [1.022, 3.5, -1, .952, 1.11], blink: [1.023, 3, -1, .96, 1.08],
  },
  clara: {
    desperate: [1.018, -5.3, -.7, 1.027, 1.1], relieved: [1.018, -5.6, -.7, 1.022, 1.1],
    uneasy: [1.018, -5.6, -.7, 1.023, 1.1], blink: [1.018, -5.6, -.7, 1.015, 1.08],
  },
  simon: {
    amused: [1.018, -2.4, -.7, .925, .935], confrontational: [1.020, -2.7, -.7, .93, .936],
    resigned: [1.020, -2.3, -.9, .93, .936], blink: [1.016, -4, -.7, .932, .935],
  },
  rajiv: {
    bored: [1.017, -2.2, -.6, .985, 1.08], indignant: [1.017, -2.6, -.6, .985, 1.09],
    relieved: [1.017, -2.2, -.6, .98, 1.08], blink: [1.018, -2.1, -.6, .987, 1.07],
  },
  hayes: {
    alarmed: [1.006, 2.6, -.2, 1.022, 1.04], impatient: [1.007, 2.9, -.4, 1.022, 1.04],
    stern: [1.006, 3, -.3, 1.016, 1.04], blink: [1.008, 2.5, -.4, 1.018, 1.035],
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
  const contrast = pose === 'blink' ? 1 : subject === 'mara' ? 1.02 : 1.015;
  return { rect, mirror, filter: `brightness(${brightness}) contrast(${contrast}) saturate(${saturation})` };
}
