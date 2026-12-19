import { assetUrl, decodeSprite } from './assets';

export const menuArtworkPaths = {
  hallway: 'menu/hallway-master-v1.webp',
  reach: 'menu/hand-reach.webp',
  grip: 'menu/hand-grip.webp',
  logo: 'branding/logo.svg',
} as const;

export const menuArtwork = (key: keyof typeof menuArtworkPaths) => assetUrl(menuArtworkPaths[key]);

export async function preloadMenuArtwork(): Promise<void> {
  // Reuse the scene decoder's cache. A failed preload should leave the game usable.
  await Promise.allSettled(Object.values(menuArtworkPaths).map(path => decodeSprite(assetUrl(path))));
}
