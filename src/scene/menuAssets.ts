import { assetUrl, decodeSprite } from './assets';

export const menuArtwork = {
  hallway: assetUrl('menu/hallway-master-v1.png'),
  reach: assetUrl('menu/hand-reach.png'),
  grip: assetUrl('menu/hand-grip.png'),
  logo: assetUrl('branding/logo.svg'),
} as const;

export async function preloadMenuArtwork(): Promise<void> {
  // Reuse the scene decoder's cache. A failed preload should leave the game usable.
  await Promise.allSettled(Object.values(menuArtwork).map(decodeSprite));
}
