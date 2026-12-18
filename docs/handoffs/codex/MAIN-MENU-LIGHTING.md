# Main menu focused lighting

Base `883d3d16a4df08fc232b43af1a45115c9e4d1dca` on `main`. This pass supersedes the atmosphere described in the integration handoff. Gameplay contracts and source artwork were untouched.

`src/components/MainMenu.tsx` and `src/styles/main-menu.css` use the approved preview's warm screen-blended lamp, multiply-blended radial falloff, and soft vignette. The lamp fluctuates subtly at idle and stays steady in reduced motion. Removed the fog layers, dust canvas, and obsolete `src/scene/menuAtmosphere.ts` renderer. Updated `tests/visual/main-menu-flow.mjs` to check the lighting layers and absence of the particle renderer.

Typecheck, production build, and 15 logic tests passed. Edge passed the menu checks at 1920 × 1080, 1366 × 768, 1280 × 720, and letterboxed 1600 × 800, including the registered opening, single session initialization, reduced motion, and missing-grip recovery. Visually inspected the focused lighting in a temporary 1366 × 768 Edge capture.

Awaiting Creative Director approval. No commit or push.
