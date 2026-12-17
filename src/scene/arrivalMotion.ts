import { STAGE_COORDINATES } from '../contracts';
import { subjectPlacement } from './geometry';

const [entranceX, , entranceWidth] = subjectPlacement('entrance');
const travel = 100 * (STAGE_COORDINATES.subjectCenterX - entranceX - entranceWidth / 2) / STAGE_COORDINATES.masterArtWidth;
const timing: KeyframeAnimationOptions = { duration: 1450, fill: 'both' };

/** Bind the lifecycle of both visual tracks to one captured arrival callback. */
export function playArrival(subject: HTMLDivElement | null, door: HTMLDivElement | null, onComplete: () => void) {
  let active = true;
  const tracks: Animation[] = [];
  let loadDeadline: number | undefined;
  const artwork = [subject?.querySelector('img'), door?.querySelector('img')];

  async function play() {
    if (!subject || !door || !subject.animate || !door.animate ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ready = await Promise.race([
      Promise.all(artwork.map(img => img?.decode())).then(() => artwork.every(Boolean)),
      new Promise<false>(resolve => { loadDeadline = window.setTimeout(() => resolve(false), 1600); }),
    ]);
    if (!ready || !active) return;

    tracks.push(door.animate([
      { opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 1, offset: 0.75 }, { opacity: 0 },
    ], timing));
    tracks.push(subject.animate([
      { opacity: 0, transform: 'translateX(0%)' },
      { opacity: 1, transform: 'translateX(1%)', offset: 0.19 },
      { opacity: 1, transform: `translateX(${travel}%)`, offset: 0.87 },
      { opacity: 1, transform: `translateX(${travel}%)` },
    ], timing));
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
