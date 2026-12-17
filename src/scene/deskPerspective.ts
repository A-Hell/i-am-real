import type { DeskObjectId } from '../contracts';
import type { MasterRect } from './assets';

type DeskPlacement = {
  rect: MasterRect;
  /** Horizontal displacement of the top edge in master pixels. The contact edge stays fixed. */
  topOffset?: number;
  shadow: MasterRect;
  shadowAngle?: number;
};

// The artwork's desktop rails meet approximately at (836, -105). The source
// props already have drawn perspective and yaw. These are residual corrections
// in master space, referenced to each prop's contact edge rather than its center.
const placements = {
  'call-idle': { rect: [53, 702, 104, 92], topOffset: 13, shadow: [48, 776, 109, 27] },
  'handbook-closed': { rect: [217, 643, 254, 191], topOffset: 19, shadow: [209, 812, 267, 31] },
  'notebook-closed': { rect: [1017, 671, 184, 161], topOffset: -9, shadow: [1018, 814, 192, 26] },
  pencil: { rect: [1216, 728, 79, 92], shadow: [1203, 770, 110, 9], shadowAngle: 49 },
  'officer-id': { rect: [290, 576, 123, 32], topOffset: 5, shadow: [283, 596, 135, 18] },
  'stamp-green': { rect: [1314, 634, 131, 165], shadow: [1311, 782, 147, 27] },
  'stamp-red': { rect: [1468, 634, 139, 165], shadow: [1465, 782, 155, 27] },
} as const satisfies Record<Exclude<DeskObjectId, 'call-pressed'>, DeskPlacement>;

export function getDeskPlacement(id: DeskObjectId): DeskPlacement {
  return placements[id === 'call-pressed' ? 'call-idle' : id];
}
