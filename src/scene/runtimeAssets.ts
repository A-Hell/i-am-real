const root = `${import.meta.env.BASE_URL}assets/`;
export const canonicalAssetUrl = (path: string) => `${root}${path}`;

const downloads = new Map<string, Promise<Blob>>();
const objectUrls = new Map<string, string>();
const audio = new Map<string, Promise<AudioBuffer>>();
let decoder: OfflineAudioContext | undefined;

export function downloadAsset(path: string) {
  const url = canonicalAssetUrl(path);
  let task = downloads.get(url);
  if (!task) {
    task = (async () => {
      const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${path}`);
      const blob = await response.blob();
      if (!blob.size) throw new Error(`Empty asset: ${path}`);
      return blob;
    })().catch(error => {
      downloads.delete(url);
      throw error;
    });
    downloads.set(url, task);
  }
  return task;
}

export const preparedAssetUrl = (path: string) => objectUrls.get(path);

export function assetUrl(path: string) {
  return preparedAssetUrl(path) ?? canonicalAssetUrl(path);
}

export async function retainMediaUrl(path: string) {
  const blob = await downloadAsset(path);
  if (!objectUrls.has(path)) objectUrls.set(path, URL.createObjectURL(blob));
  return assetUrl(path);
}

export function invalidateAsset(path: string) {
  downloads.delete(canonicalAssetUrl(path));
  audio.delete(path);
  const url = objectUrls.get(path);
  if (url) URL.revokeObjectURL(url);
  objectUrls.delete(path);
}

export function decodeAudioAsset(path: string) {
  let task = audio.get(path);
  if (!task) {
    task = downloadAsset(path).then(async blob => {
      decoder ??= new OfflineAudioContext(1, 1, 48000);
      return decoder.decodeAudioData(await blob.arrayBuffer());
    }).catch(error => {
      invalidateAsset(path);
      throw error;
    });
    audio.set(path, task);
  }
  return task;
}
