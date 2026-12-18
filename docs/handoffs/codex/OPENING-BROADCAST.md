# Opening broadcast V5

Base `48003ae355bc348222280f0dc2414fdbed478826` on `main`. Built on the existing staged settings and credits work. The index was left in place. No gameplay, canon, shared contracts, staging, commit or push changes were made for this pass.

## Production integration

- `src/components/OpeningBroadcast.tsx` starts the A2 audio automatically on fresh launch and displays timed captions automatically. Skip Intro is the only broadcast control. The mixed master follows the existing master and music settings. If audio is blocked, muted, or unavailable, the intro continues on a monotonic clock. Missing art advances to the menu, and every exit releases the animation loop and audio source.
- `src/scene/broadcastRenderer.ts` ports the approved V5 renderer and caption splits. `src/scene/broadcastAssets.ts` uses the existing Vite-base-aware resolver. The verified package comprises nine media files and one timeline at `public/assets/broadcast/`, with 31 visual beats, 26 speech cues and the original 105.12-second duration. The source renderer, preview HTML, prompt and manifest are in `docs/art-reference/opening-broadcast/` outside the production build.
- `src/styles/opening-broadcast.css` fits the 4:3 curved CRT picture inside the existing 16:9 stage and applies the 1.62-second black-to-hallway handoff. Skip Intro uses a borderless text button with an underline on keyboard focus or hover. Reduced motion uses a brief static black frame. `src/App.tsx` and `src/components/MainMenu.tsx` mount the real menu once and permit its existing theme only after the broadcast source is stopped. The normal Begin Shift cinematic, ending returns and game fixtures bypass repeat playback. `?view=menu` is a development-only menu entry.

## Verification

- Typecheck, root production build and all 15 logic tests passed. Built under `/broadcast-review/` and verified HTTP 200 and byte lengths for all nine media files, plus the timeline. No reference HTML, manifest or audition media entered the build.
- The focused Edge test compared the production renderer to the approved V5 renderer at all eleven prescribed timestamps using normalized grain. After the control changes, typecheck, production build and the focused test passed again. The test verified the live A2 signal without a gesture where autoplay was permitted, silent continuation where autoplay was denied, captions on by default, and a borderless Skip Intro. It also checked all four caption splits, startup/middle/warning/title skips, keyboard and double input, global mute, missing-art fallback, reduced motion and fixture bypass. Tested 1920 × 1080, 1366 × 768, 1280 × 720 and letterboxed 1600 × 800.
- After removing the caption button, typecheck, production build and the focused Edge test passed. The browser verified that Skip Intro is the only button during both audible playback and the autoplay fallback, and that captions still render in both modes.
- The original focused browser pass also ran against the subdirectory production preview. The existing menu and Begin Shift regression passed, and the campaign browser regression passed all 11 subjects, 22 arrivals and departures, 37 records and 17 templates.
- The real-time 105.12-second Edge pass reached the title and natural black cut. It confirmed that the A2 media source was released, that the hallway theme began once after the broadcast was removed, and that Begin Shift handed off to the real room.
- Both PH07 ending routes passed. The ending test records the interrupted line as it appears so taking a screenshot cannot miss its short hold. Its mute assertion also accepts a suspended Web Audio context.
- Reproduce via `node tests/visual/capture-foundations.mjs http://127.0.0.1:5214/ --broadcast` or `--broadcast-full` for real-time playback. The production preview check accepts `--broadcast --production` and a base-prefixed URL. Browser audio was measured from the live A2 stream. A physical listening pass was unavailable in this session.

Await Creative Director review before staging, committing or pushing the broadcast changes.
