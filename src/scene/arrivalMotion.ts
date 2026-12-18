import { STAGE_COORDINATES } from '../contracts';
import { subjectPlacement } from './geometry';
import { playRoomRecording } from './audio';
import { roomSteps } from './recordedAudio';

const [left, top, width, height] = subjectPlacement('entrance');
const originX = left + width / 2;
const originY = top + height;
const { masterArtWidth, masterArtHeight, subjectCenterX } = STAGE_COORDINATES;
export const travelPivot = `${100 * originX / masterArtWidth}% ${100 * originY / masterArtHeight}%`;
const duration = 2100;
const closeLead = 0.125;
const entryDelayMs = 500;
const timing: KeyframeAnimationOptions = { duration, fill: 'both' };
const doorway = {
  entry: { open: 0, close: 0.63 },
  exit: { open: 0.47, close: 1 },
};
const contacts = {
  entry: [0.22, 0.32, 0.43, 0.54, 0.65, 0.75],
  exit: [0.30, 0.41, 0.52, 0.63, 0.75, 0.86],
};
let lastStep = -1;

function nextStep() {
  // Select from all other variants on subsequent contacts.
  const pick = Math.floor(Math.random() * (lastStep < 0 ? roomSteps.length : roomSteps.length - 1));
  lastStep = lastStep >= 0 && pick >= lastStep ? pick + 1 : pick;
  return roomSteps[lastStep];
}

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
  let completed = false;
  const tracks: Animation[] = [];
  const stopCues: (() => void)[] = [];
  const direction = departing ? 'exit' : 'entry';
  let loadDeadline: number | undefined;
  let entryDelayTimer: number | undefined;

  async function play() {
    if (!subject?.animate || !door?.animate || !seat?.animate ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (!departing) {
      await new Promise<void>(resolve => {
        entryDelayTimer = window.setTimeout(() => {
          entryDelayTimer = undefined;
          resolve();
        }, entryDelayMs);
      });
      if (!active) return;
    }

    const images = [subject.querySelector('img'), door.querySelector('img'), seat.querySelector('img')];
    const ready = await Promise.race([
      Promise.all(images.map(img => img?.decode())).then(() => images.every(Boolean)),
      new Promise<false>(resolve => { loadDeadline = window.setTimeout(() => resolve(false), 1600); }),
    ]);
    if (!ready || !active) return;

    const switchAt = departing ? .14 : .86;
    tracks.push(door.animate(departing ? [
      { opacity: 0 }, { opacity: 0, offset: doorway.exit.open }, { opacity: 1, offset: .64 }, { opacity: 1, offset: .89 }, { opacity: 0 },
    ] : [
      { opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .45 }, { opacity: 0, offset: doorway.entry.close }, { opacity: 0 },
    ], timing));
    tracks.push(subject.animate(route(departing ? exit : entry), timing));
    tracks.push(subject.animate(cut(switchAt, !departing), timing));
    tracks.push(seat.animate(cut(switchAt, departing), timing));
    if (seatContact) tracks.push(seatContact.animate(cut(switchAt, departing), timing));
    const start = document.timeline.currentTime;
    if (start !== null) tracks.forEach(track => { track.startTime = start; });
    const { open, close } = doorway[direction];
    const sounds = [
      playRoomRecording('room-door-open', 0.60, open * duration / 1000),
      ...contacts[direction].map((contact, index, all) => {
        const progress = index / (all.length - 1);
        const proximity = departing ? 1 - progress : progress;
        return playRoomRecording(nextStep(), 0.32 + proximity * 0.36, contact * duration / 1000 - 0.075);
      }),
      playRoomRecording('room-door-close', 0.68, close * duration / 1000 - closeLead),
    ];
    for (const stop of sounds) if (stop) stopCues.push(stop);
    await Promise.all(tracks.map(track => track.finished));
    completed = true;
  }

  void play().catch(() => {
    // Missing and undecodable assets share the reduced-motion completion path.
  }).then(() => {
    window.clearTimeout(loadDeadline);
    if (active) {
      // The reduced-motion/missing-art path closes immediately with the same contact.
      if (!tracks.length) playRoomRecording('room-door-close', 0.68, 0, closeLead - 0.004);
      onComplete();
    }
  });

  return () => {
    active = false;
    window.clearTimeout(entryDelayTimer);
    window.clearTimeout(loadDeadline);
    tracks.forEach(track => track.cancel());
    if (!completed) stopCues.forEach(stop => stop());
  };
}
