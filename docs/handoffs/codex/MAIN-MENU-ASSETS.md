# Main menu asset organization

Base `883d3d16a4df08fc232b43af1a45115c9e4d1dca` on `main`. The user approved adding these files alongside the staged work. Codex made no commits or staging changes. Gameplay and contracts were untouched.

## Runtime files

- `public/assets/menu/hallway-master-v1.png` — 1672 × 941 opaque RGB master.
- `public/assets/menu/hand-reach.png` and `public/assets/menu/hand-grip.png` — original 1254 × 1254 RGBA sprites.
- `public/assets/branding/logo.svg` — approved vector lockup.
- `src/scene/menuAssets.ts` resolves the four assets through `assetUrl` and preloads them through the scene decoder. `src/App.tsx` calls the preloader on the normal app entry, outside the visual fixtures. The current game entry remains in place pending menu implementation.

## Reference files

`docs/art-reference/main-menu/` contains `placement.json`, `README.md`, `registration-preview.png`, `closeup-camera-preview.jpg`, `hand-reach-registration-preview.jpg`, `hand-grip-registration-preview.jpg`, `logo.png`, and `main-menu-preview.html`. The raster logo is the alternate of the runtime lockup. The standalone prototype remains a development reference. No favicon or audio files were supplied.

## Verification

- Typecheck, production build, and all 15 logic tests passed.
- Edge observed all four startup image requests return HTTP 200 in Vite dev and a production preview under `/asset-check/`.
- Compared extracted, built and served artwork byte-for-byte with the supplied ZIP. Confirmed the hand sprite dimensions and alpha channels. The built menu and branding directories contain only the four runtime files. None of the reference files or duplicate logo entered the build.

This pass covers asset organization and preloading. The menu UI, camera choreography and audio are pending their own integration task.
