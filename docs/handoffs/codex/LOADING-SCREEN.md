# V4 startup loading screen

Base `48003ae355bc348222280f0dc2414fdbed478826` on `main`. Implemented alongside the existing staged audio and settings work and the uncommitted broadcast. No gameplay, canon, contract, index, commit or push changes.

## Integration

- `src/components/LoadingScreen.tsx`, `src/styles/loading-screen.css` and `src/App.tsx` mount the 16:9 V4 splash on the normal entry. The splash fades to black after actual completion and hands off to the existing broadcast. Development views and menu returns bypass startup.
- A desktop hint below the left edge of the loading bar reads “Press F11 for fullscreen.” Narrow and coarse-pointer displays omit the hint. On failure, Retry uses that space.
- `public/assets/loading/loading-portrait.webp` preserves the kit artwork verbatim. The kit lockup is byte-identical to the broadcast title and uses that existing file. The unmodified V4 preview is in `docs/art-reference/loading-screen/`, outside the production build.
- `src/scene/startupAssets.ts` builds the manifest from the production artwork, character, desk, document, menu, intro and audio declarations. All seventeen document layouts are bundled HTML/CSS and use shared paper, seals and projected portraits. The reference template PNGs, alternate artwork, unused audio and promotional video are excluded. CRT and telephone visuals are already implemented in HTML/CSS.
- `src/scene/runtimeAssets.ts` deduplicates requests and retains reusable compressed data, stable media URLs and decoded audio buffers. Critical image handles remain resident. Later images are validated in a three-job preparation queue, then retained as compressed bytes and decoded into a bounded image cache ahead of use. The browser's normal HTTP cache revalidates public files on reload. No service worker was added.
- Progress counts one completed response body and one successful preparation milestone per required asset. At most five download jobs and three preparation jobs run concurrently. The intro mounts only after all jobs pass. Failed downloads or invalid content are retried with backoff. An on-screen Retry keeps successful work. Broadcast audio is decoded for validation without playing, and the existing autoplay and mute behavior applies at handoff.

## Verification

- Typecheck, production builds at root and under `/loading-review/` and all 15 logic tests passed.
- The actual manifest requested 164 files. Their on-disk total is 94,013,303 bytes, including 79 character frames, 11 portraits, 10 broadcast resources, 21 PH08 recordings and eight ending recordings. Both dev and base-prefixed production ran the startup regression. With a late Hayes frame held, the splash stayed below 100%, and neither the broadcast nor menu mounted. After release, Edge reached captions, the menu and Mara's introduction with fresh asset URLs blocked. The splash was checked at 1920 × 1080, 1366 × 768, 1280 × 720, 1600 × 800 and 390 × 844.
- Local cold time to ready, including the deliberate hold, was 1.88 s in development and 2.77–5.86 s in production. A warm production reload reached the broadcast in 2.63 s with reduced motion and transferred 49,200 asset bytes including HTTP headers. The 404 test recovered by fetching only the failed frame after Retry. These local measurements exclude real-world CDNs and connections. Peak renderer memory was not measured.
- The focused Edge broadcast regression passed live A2 signal, autoplay denial, automatic captions, eleven V5 checkpoints, keyboard/skip, reduced motion and development bypasses.
- The base-prefixed production menu regression passed the four layout sizes, lighting and camera checks, keyboard controls, opening choreography and reduced-motion opening. The complete campaign regression passed all 11 subjects, 22 arrivals and departures, 37 projected records, 17 templates and case-boundary cleanup.
- Both ending routes passed after the startup gate with fresh asset URLs blocked, including cached Hayes expression and slam frames, decoded telephone, heartbeat and impacts, credits, aggregate reports and Return to Main Menu.
- The PH08 regression passed 21 decoded recordings, gesture unlock, theme fade, menu latch, timed room and desk cues, departure and reduced motion. Test instrumentation now observes the shared blob decoder and checks the current standalone credits and stamp choreography through their existing regressions.
- Reproduce startup with `node tests/visual/capture-foundations.mjs http://127.0.0.1:5214/ --startup`. Run against a base-prefixed Vite preview by supplying the prefixed URL and `--production`. The harness can also run `--broadcast`, `--campaign` and `--startup-endings`.

Await Creative Director approval before committing.
