import { STAGE_COORDINATES } from '../contracts';
import { subjectPlacement } from './geometry';

const [entranceX, , entranceWidth] = subjectPlacement('entrance');
const travel = 100 * (STAGE_COORDINATES.subjectCenterX - entranceX - entranceWidth / 2) / STAGE_COORDINATES.masterArtWidth;
const timing: KeyframeAnimationOptions = { duration: 1850, fill: 'both' };
const footline = (pixels: number) => 100 * pixels / STAGE_COORDINATES.masterArtHeight;
const position = (distance: number, lift: number, scale: number) =>
  `translate(${travel * distance}%, ${footline(lift)}%) scale(${scale})`;

/** Bind the lifecycle of both visual tracks to one captured arrival callback. */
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
  const artwork = [subject?.querySelector('img'), door?.querySelector('img'), seat?.querySelector('img')];

  async function play() {
    if (!subject || !door || !seat || !subject.animate || !door.animate || !seat.animate ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ready = await Promise.race([
      Promise.all(artwork.map(img => img?.decode())).then(() => artwork.every(Boolean)),
      new Promise<false>(resolve => { loadDeadline = window.setTimeout(() => resolve(false), 1600); }),
    ]);
    if (!ready || !active) return;

    const walkEase = 'cubic-bezier(.35,.18,.58,.87)';
    const walking = departing ? [
      { opacity: 0, transform: position(1, 28, .96) },
      { opacity: 1, transform: position(1, 3, 1), offset: .21, easing: walkEase },
      { opacity: 1, transform: position(.76, 1, .98), offset: .41 },
      { opacity: 1, transform: position(.53, -5, .96), offset: .54 },
      { opacity: 1, transform: position(.30, -3, .93), offset: .66 },
      { opacity: 1, transform: position(.09, -11, .90), offset: .79 },
      { opacity: 0, transform: position(0, -15, .87), offset: .92 },
      { opacity: 0, transform: position(0, -15, .87) },
    ] : [
      { opacity: 0, transform: position(0, -13, .88) },
      { opacity: 1, transform: position(.07, -8, .91), offset: .24, easing: walkEase },
      { opacity: 1, transform: position(.27, -8, .94), offset: .36 },
      { opacity: 1, transform: position(.48, -2, .96), offset: .49 },
      { opacity: 1, transform: position(.66, -4, .98), offset: .60 },
      { opacity: 1, transform: position(.84, 2, 1), offset: .72, easing: walkEase },
      { opacity: 1, transform: position(1, 5, 1), offset: .82 },
      { opacity: 0, transform: position(1, 31, .97), offset: .98 },
      { opacity: 0, transform: position(1, 31, .97) },
    ];
    tracks.push(door.animate(departing ? [
      { opacity: 0 }, { opacity: 0, offset: .40 }, { opacity: 1, offset: .58 }, { opacity: 1, offset: .91 }, { opacity: 0 },
    ] : [
      { opacity: 0 }, { opacity: 1, offset: .17 }, { opacity: 1, offset: .61 }, { opacity: 0, offset: .82 }, { opacity: 0 },
    ], timing));
    tracks.push(subject.animate(walking, timing));
    const seatFrames = departing ? [
      { opacity: 1 }, { opacity: 1, offset: .06 }, { opacity: 0, offset: .21 }, { opacity: 0 },
    ] : [
      { opacity: 0 }, { opacity: 0, offset: .82 }, { opacity: 1, offset: .98 }, { opacity: 1 },
    ];
    tracks.push(seat.animate(seatFrames, timing));
    if (seatContact) tracks.push(seatContact.animate(seatFrames, timing));
    await Promise.all(tracks.map(track => track.finished));
  }

  void play().catch(() => {
    // Asset failures and cancelled or unavailable animations share the skip path.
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
