import { ACTIVE_SUBJECT_IDS } from '../data/cases';
import { deskAndRoomPaths, documentPaperPath, endingTitlePath, loadSprite, portraitPath, subjectArtPaths } from './assets';
import { broadcastArtPaths, broadcastMixPath, broadcastTimelinePath, broadcastTitlePath, readBroadcastTimeline } from './broadcastAssets';
import { endingAudioPaths } from './endingAudio';
import { handbookIllustrations } from './handbookAssets';
import { menuArtworkPaths } from './menuAssets';
import { recordedPaths } from './recordedAudio';
import { assetUrl, decodeAudioAsset, downloadAsset, invalidateAsset, retainMediaUrl } from './runtimeAssets';

export const splashPortrait = 'loading/loading-portrait.webp';
export const splashTitle = broadcastTitlePath;

const fonts = {
  'fonts/dm-mono.ttf': ['IAR-Mono', '400'],
  'fonts/oswald-bold.ttf': ['IAR-Display', '700'],
} as const;
type FontPath = keyof typeof fonts;
const fontJobs = new Map<FontPath, Promise<FontFace>>();

function prepareFont(path: FontPath) {
  let task = fontJobs.get(path);
  if (!task) {
    task = downloadAsset(path).then(async blob => {
      const [family, weight] = fonts[path];
      const face = await new FontFace(family, await blob.arrayBuffer(), { weight }).load();
      document.fonts.add(face);
      return face;
    }).catch(error => {
      fontJobs.delete(path);
      throw error;
    });
    fontJobs.set(path, task);
  }
  return task;
}

export const loadUiFonts = () => Promise.allSettled((Object.keys(fonts) as FontPath[]).map(prepareFont));

type Kind = 'image' | 'audio' | 'broadcast-mix' | 'timeline' | 'font';
type AssetJob = { path: string; kind: Kind; retainImage?: boolean };

const images = (paths: readonly string[], retainImage = false): AssetJob[] =>
  paths.map(path => ({ path, kind: 'image', retainImage }));
const sounds = (paths: readonly string[]): AssetJob[] => paths.map(path => ({ path, kind: 'audio' }));

const [firstSubject, ...laterSubjects] = ACTIVE_SUBJECT_IDS;
const paths: AssetJob[] = [
  ...images([splashPortrait, splashTitle], true),
  ...(Object.keys(fonts) as FontPath[]).map((path): AssetJob => ({ path, kind: 'font' })),
  { path: broadcastTimelinePath, kind: 'timeline' },
  ...images(broadcastArtPaths, true),
  { path: broadcastMixPath, kind: 'broadcast-mix' },
  ...images(Object.values(menuArtworkPaths), true),
  ...images([...deskAndRoomPaths, documentPaperPath, ...subjectArtPaths(firstSubject), portraitPath(firstSubject)], true),
  ...sounds(recordedPaths),
  ...images(Object.values(handbookIllustrations)),
  ...sounds(endingAudioPaths),
  ...images([endingTitlePath, ...laterSubjects.flatMap(id => [...subjectArtPaths(id), portraitPath(id)])]),
];
export const startupManifest = [...new Map(paths.map(job => [job.path, job])).values()];

async function prepare(job: AssetJob) {
  const { path } = job;
  switch (job.kind) {
    case 'image': {
      const src = await retainMediaUrl(path);
      if (job.retainImage || !window.createImageBitmap || path.endsWith('.svg')) await loadSprite(src, job.retainImage);
      else (await createImageBitmap(await downloadAsset(path))).close();
      return;
    }
    case 'audio':
      await decodeAudioAsset(path);
      return;
    case 'broadcast-mix': {
      await retainMediaUrl(path);
      // Verify that the complete recording decodes without starting playback.
      const decoder = new OfflineAudioContext(1, 1, 48000);
      await decoder.decodeAudioData(await (await downloadAsset(path)).arrayBuffer());
      return;
    }
    case 'timeline':
      await readBroadcastTimeline();
      return;
    case 'font':
      await prepareFont(path as FontPath);
  }
}

function limit(concurrency: number) {
  let active = 0;
  const queue: (() => void)[] = [];
  return (work: () => Promise<void>) => new Promise<void>((resolve, reject) => {
    const run = () => {
      active++;
      void work().then(resolve, reject).finally(() => {
        active--;
        queue.shift()?.();
      });
    };
    if (active < concurrency) run();
    else queue.push(run);
  });
}

const listeners = new Set<() => void>();
const downloaded = new Set<string>();
const prepared = new Set<string>();
const total = startupManifest.length;
type Status = 'loading' | 'finalizing' | 'ready' | 'failed';
let snapshot: { status: Status; percent: number } = { status: 'loading', percent: 0 };
let pending: Promise<boolean> | undefined;
const network = limit(5);
const preparation = limit(3);

export function warmUpcomingSubject(caseIndex: number) {
  const next = ACTIVE_SUBJECT_IDS[caseIndex + 1];
  if (snapshot.status !== 'ready' || !next) return;
  for (const path of [...subjectArtPaths(next), portraitPath(next)]) {
    void preparation(async () => { await loadSprite(assetUrl(path)); }).catch(() => {});
  }
}

function publish(status?: Status) {
  const completed = downloaded.size + prepared.size;
  snapshot = {
    status: status ?? (downloaded.size === total ? 'finalizing' : 'loading'),
    percent: status === 'ready' ? 100 : Math.min(99, Math.floor(completed * 100 / (total * 2))),
  };
  listeners.forEach(listener => listener());
}

async function prepareWithRetry(job: AssetJob) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await network(async () => { await downloadAsset(job.path); });
      downloaded.add(job.path);
      publish();
      await preparation(() => prepare(job));
      prepared.add(job.path);
      publish();
      return;
    } catch (error) {
      invalidateAsset(job.path);
      if (attempt === 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }
}

export function startLoading(): Promise<boolean> {
  if (pending) return pending;
  for (const path of downloaded) if (!prepared.has(path)) downloaded.delete(path);
  publish();
  pending = Promise.allSettled(startupManifest.filter(job => !prepared.has(job.path)).map(prepareWithRetry))
    .then(results => {
      if (results.some(result => result.status === 'rejected')) {
        pending = undefined;
        publish('failed');
        return false;
      }
      document.documentElement.style.setProperty('--prepared-paper', `url("${assetUrl(documentPaperPath)}")`);
      publish('ready');
      return true;
    });
  return pending;
}

export const startupSnapshot = () => snapshot;
export function subscribeToStartup(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
