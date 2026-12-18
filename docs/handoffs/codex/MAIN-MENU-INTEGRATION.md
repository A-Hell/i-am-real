# Main menu integration

Base `883d3d16a4df08fc232b43af1a45115c9e4d1dca` on `main`. The work is uncommitted. Existing staged changes, approved artwork, the menu asset loader, gameplay, canon, and shared contracts were left untouched.

## Presentation

- `src/App.tsx`, `src/components/MainMenu.tsx`, `src/styles/main-menu.css`, and `src/scene/menuMotion.ts` bring the approved prototype into the existing application. The default route opens on the hallway. The artwork stays in the 1672 × 941 registration space. The logo and keyboard-accessible choices move with the door.
- Begin Shift runs the approved camera approach and reach-to-grip swap. The grip turns at the registered knob and the door stays closed. At the cut, the existing `ScreeningRoom` mounts behind black and initializes the real session once. Room controls unlock after the fade. Reduced motion replaces the camera approach and hand movement with a shorter blackout and fade.
- `src/scene/menuAtmosphere.ts` adds two floor-level fog layers and 28 dust motes with depth, drift, and lamp-localized visibility. Cool peripheral shadows, a vignette, and irregular fluctuations preserve the warm lamp. Fog and dust fade during the approach. Reduced motion keeps the idle atmosphere still.
- `tests/visual/main-menu-flow.mjs` verifies the menu in Edge. Existing visual runners now opt into `?view=game` via `tests/visual/game-url.mjs`. The other development fixture routes remain available.

## Audio and credits

`src/scene/menuAudio.ts` defines optional playback, volume, and cleanup for approved recordings. Menu sound settings apply to the menu and opening. The screening room retains its existing mute control. The latch cue is scheduled on the same frame as the hard cut. No approved recordings were supplied, so these cues are currently silent. Register each clip in `availableRecordings` when it lands in `public/assets/audio/menu/`.

- `fluorescent-hum.ogg`, `ventilation.ogg`, `distant-footsteps.ogg`
- `officer-footsteps.ogg`, `handle-movement.ogg`, `latch-click.ogg`, `chair-scrape.ogg`

Credits show the approved Creative Director attribution. Final credits are pending.

## Verification

- Typecheck and production build pass. All 15 logic tests pass.
- Edge passes the development menu and the production menu served under `/menu-check/`. Checked 1920 × 1080, 1366 × 768, 1280 × 720, and a letterboxed 1600 × 800. Verified camera return, keyboard dialogs, blocked grip recovery, reduced motion, fog and dust fade, one session start, and the first CALL through Mara’s player-started introduction.
- The existing campaign browser regression passes for all 11 subjects, 22 entrance and departure transitions, 37 projected records, and 17 document templates. Spot-checked the hallway and grip against the art reference in temporary Edge captures. No captures were added to the repository.

Run `node tests/visual/capture-foundations.mjs http://127.0.0.1:5198/ --main-menu` against the dev server. Add `--production` when targeting a production preview. Awaiting approval to commit.
