import { STAGE_COORDINATES } from '../contracts';
import { subjectPlacement } from './geometry';

const [left, top, width, height] = subjectPlacement('entrance');
const originX = left + width / 2;
const originY = top + height;
const { masterArtWidth, masterArtHeight, subjectCenterX } = STAGE_COORDINATES;
export const travelPivot = `${100 * originX / masterArtWidth}% ${100 * originY / masterArtHeight}%`;
const timing: KeyframeAnimationOptions = { duration: 2100, fill: 'both' };

type Waypoint = readonly [time: number, x: number, footY: number, scale: number];
const threshold: readonly [number, number, number] = [123, 637, .57];
const stand: readonly [number, number, number] = [subjectCenterX, 655, 1.06];
const crouch: readonly [number, number, number] = [subjectCenterX, 674, 1.06];
const entry: readonly Waypoint[] = [
  [0, ...threshold], [.15, ...threshold], [.32, 310, 643, .68],
  [.53, 542, 655, .86], [.68, 730, 659, 1.01], [.77, ...stand], [.86, ...crouch], [1, ...crouch],
];
const exit: readonly Waypoint[] = [
  [0, ...crouch], [.14, ...crouch], [.26, ...stand], [.39, 730, 659, 1.01],
  [.57, 542, 655, .86], [.76, 310, 643, .68], [.89, ...threshold], [1, ...threshold],
];

function route(waypoints: readonly Waypoint[]): Keyframe[] {
  return waypoints.map(([offset, x, y, scale], index) => ({
    offset,
    transform: `translate(${100 * (x - originX) / masterArtWidth}%, ${100 * (y - originY) / masterArtHeight}%) scale(${scale})`,
    easing: index === 1 ? 'ease-in' : index === waypoints.length - 3 ? 'ease-out' : 'linear',
  }));
}

function cut(at: number, visibleBefore: boolean): Keyframe[] {
  const first = visibleBefore ? 1 : 0;
  return [{ opacity: first, easing: 'steps(1, jump-end)' }, { opacity: 1 - first, offset: at }, { opacity: 1 - first }];
}

/** Every track shares one timeline; only one body pose is visible at the handoff. */
export function playArrival(
  subject: HTMLDivElement | null,
  door: HTMLDivElement | null,
  seat: HTMLDivElement | null,
  seatContact: HTMLDivElement | null,
  onComplete: () => void,
  departing = false,
) {
  let active = true;
  const tracks: Animation[] = [];
  let loadDeadline: number | undefined;

  async function play() {
    if (!subject?.animate || !door?.animate || !seat?.animate ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const images = [subject.querySelector('img'), door.querySelector('img'), seat.querySelector('img')];
    const ready = await Promise.race([
      Promise.all(images.map(img => img?.decode())).then(() => images.every(Boolean)),
      new Promise<false>(resolve => { loadDeadline = window.setTimeout(() => resolve(false), 1600); }),
    ]);
    if (!ready || !active) return;

    const switchAt = departing ? .14 : .86;
    tracks.push(door.animate(departing ? [
      { opacity: 0 }, { opacity: 0, offset: .47 }, { opacity: 1, offset: .64 }, { opacity: 1, offset: .89 }, { opacity: 0 },
    ] : [
      { opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .45 }, { opacity: 0, offset: .63 }, { opacity: 0 },
    ], timing));
    tracks.push(subject.animate(route(departing ? exit : entry), timing));
    tracks.push(subject.animate(cut(switchAt, !departing), timing));
    tracks.push(seat.animate(cut(switchAt, departing), timing));
    if (seatContact) tracks.push(seatContact.animate(cut(switchAt, departing), timing));
    const start = document.timeline.currentTime;
    if (start !== null) tracks.forEach(track => { track.startTime = start; });
    await Promise.all(tracks.map(track => track.finished));
  }

  void play().catch(() => {
    // Missing and undecodable assets share the reduced-motion completion path.
  }).then(() => {
    window.clearTimeout(loadDeadline);
    if (active) onComplete();
  });

  return () => {
    active = false;
    window.clearTimeout(loadDeadline);
    tracks.forEach(track => track.cancel());
  };
}
