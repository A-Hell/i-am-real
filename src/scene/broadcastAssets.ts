import { assetUrl, loadSprite } from './assets';
import { downloadAsset } from './runtimeAssets';
import type { BroadcastCut, BroadcastLine, BroadcastPlate, CaptionSplit } from './broadcastRenderer';

const art = {
  sheet: 'archival-plates.webp',
  new: 'approved-picture-plates.webp',
  abstract: 'identity-plates.webp',
  room: 'interrogation-room.webp',
  mouth: 'mouth-articulation.webp',
  national: 'national-seal.webp',
  hra: 'hra-seal.webp',
  title: 'title-lockup.webp',
} satisfies Record<BroadcastPlate, string>;

export interface BroadcastTimeline {
  duration: number;
  titleAt: number;
  titleFadeAt: number;
  blackAt: number;
  cuts: BroadcastCut[];
  lines: BroadcastLine[];
  captionSplits: Record<string, CaptionSplit>;
}

export const broadcastMixPath = 'broadcast/audio/broadcast-a2-final-mix.mp3';
export const broadcastTimelinePath = 'broadcast/timeline.json';
const platePath = (key: BroadcastPlate) => `broadcast/art/${art[key]}`;
export const broadcastArtPaths = (Object.keys(art) as BroadcastPlate[]).map(platePath);
export const broadcastTitlePath = platePath('title');

let timeline: Promise<BroadcastTimeline> | undefined;

export function readBroadcastTimeline(): Promise<BroadcastTimeline> {
  return timeline ??= downloadAsset(broadcastTimelinePath).then(async blob => {
    const timing = JSON.parse(await blob.text()) as BroadcastTimeline;
    if (!(timing.duration > 0 && Number.isFinite(timing.duration)) ||
        ![timing.titleAt, timing.titleFadeAt, timing.blackAt].every(Number.isFinite) ||
        !(0 <= timing.titleAt && timing.titleAt < timing.titleFadeAt &&
          timing.titleFadeAt < timing.blackAt && timing.blackAt < timing.duration) ||
        !Array.isArray(timing.cuts) || !timing.cuts.length ||
        !timing.cuts.every(([at, shot, label]) => Number.isFinite(at) && Number.isInteger(shot) && typeof label === 'string') ||
        !Array.isArray(timing.lines) || !timing.lines.length ||
        !timing.lines.every(line => typeof line.id === 'string' && typeof line.line === 'string' &&
          Number.isFinite(line.start) && Number.isFinite(line.speech_end)) ||
        !timing.captionSplits || !Object.values(timing.captionSplits).every(
          ([at, text]) => Number.isFinite(at) && typeof text === 'string',
        )) {
      throw new Error('Invalid broadcast timeline');
    }
    return timing;
  }).catch(error => {
    timeline = undefined;
    throw error;
  });
}

export async function loadBroadcast(signal: AbortSignal) {
  const plates = Promise.all((Object.keys(art) as BroadcastPlate[]).map(async key =>
    [key, await loadSprite(assetUrl(platePath(key)))] as const));
  const [timing, entries] = await Promise.all([readBroadcastTimeline(), plates]);
  signal.throwIfAborted();
  return { timing, images: Object.fromEntries(entries) as Record<BroadcastPlate, HTMLImageElement> };
}
