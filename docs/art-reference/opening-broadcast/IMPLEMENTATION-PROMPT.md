# I am real! — Opening broadcast production integration

## Assignment

The Creative Director has approved Broadcast V5 (4:3 borderless CRT, final script, A2 narration, visual edits and audio effects). Integrate it into the production game as the skippable introductory sequence before the main menu. Keep the approved opening cinematic intact. The app must still use its existing hallway menu and normal Begin Shift flow.

Inspect the current HEAD, worktree, latest GDD, art direction, Head Agent instructions, audio loaders and app/menu contracts first. Preserve unrelated work, staging, fixtures and all existing gameplay behavior. Coordinate contract changes with the Head Agent if needed. Keep work uncommitted for Creative Director review unless explicitly authorized otherwise.

## Handoff and asset placement

- `reference/Broadcast-V5-Final-Pass.html` is the approved standalone reference. Its shot review controls, embedded menu demo and inline assets are development material only. Preserve it under `docs/art-reference/opening-broadcast/`, along with the manifest and timing/reference notes as appropriate. Do not iframe it or copy the demo menu into production.
- Copy `runtime/broadcast/` into `public/assets/broadcast/` or the equivalent established base-aware runtime location. The manifest lists the exact byte digests and relative filenames. Resolve through the existing asset URL/decoder mechanism and test deployment under a non-root base path.
- `source/broadcast-renderer.mjs` contains the approved renderer and caption function extracted from the final HTML, with the prototype hallway excluded. Port this into the current presentation architecture, e.g. `src/scene/broadcastRenderer.ts` and `src/components/OpeningBroadcast.tsx` with an appropriate stylesheet. Use existing component and type conventions. Keep one authoritative timeline and caption source.
- `timeline.json` lists all 31 intro visual beats (including the title), 26 speech cues and exact caption phrase split points. Use the whole sheet assets and their original indexing/crops in the supplied renderer. No regeneration, regrading, hero art substitution, cropping changes or extra title.
- The separate MP4 is a rendered review/promotional copy with captions baked in. It is excluded from the runtime asset pack; the production intro is still images plus code, effects, audio and optional live captions, as originally approved.
- The mixed A2 recording contains narration, CRT startup, electrical faults, rising unease, termination impact and the final signal loss. Play that exact master; do not layer duplicate hum, voice, sound effects or a second score. The existing approved Preserving Humanity main menu track is already owned by the menu. Do not install a duplicate from the reference HTML.

## Locked sequence

- Fresh normal website launch starts on black, without showing hallway or gameplay first. Preload required plates and audio, show a minimal accessible loading state if needed, then start the 105.12-second broadcast. The audio clock drives all visual events when playback is permitted; use elapsed monotonic time when muted/autoplay is blocked.
- The rigid 4:3 curved picture fills the height of the 16:9 stage against black, with no monitor casing. Preserve curved clipping, scanlines, vignette, grain, tracking tears, ghosting, fades, original plate geometry and title proportions. Fit the entire 16:9 stage to the viewport and letterbox as necessary; never stretch or crop away the CRT edges. The restaged interrogation room at 70.34 seconds is introductory imagery only; existing in-game room artwork stays unchanged.
- Preserve all script punctuation, timing, seal artwork, the exact red block exclamation and the mouth articulation near 95.46. Do not imply a reliable physical android tell or add lore.
- At 98.229 seconds show the approved single-line **I AM REAL!** title. The signal fades completely to black by 104.95 seconds. Natural completion at 105.12 seconds transfers into the real hallway menu once. The reference's hallway transition takes 1.62 seconds; maintain a similar fade and fade in the existing menu theme. No music overlap between the broadcast and menu.
- Skip Intro is visible and keyboard-accessible from the first frame. On skip, stop broadcast audio promptly and transition via black to the same menu handoff; do not jump through unseen footage or require confirmation. Both natural and early exits converge on one idempotent transition. Allow Escape to skip only if consistent with existing input handling.
- Returning to main menu after an ending or a session must not replay the intro. A fresh normal application boot may replay it. Existing fixture/test URLs, including explicit game views, retain their intended behavior and bypass the intro.

## Audio and accessibility

- Attempt automatic playback on actual website loading. Browser autoplay restrictions are expected. If denied, continue visuals and captions using the silent clock and provide a small accessible Replay with sound action that starts at frame zero after a user gesture. Skip remains available. Do not block the menu behind audio permission.
- Honor existing master mute, volume, and music settings. Audio setting changes apply to the broadcast and menu in accordance with existing behavior. Handle blocked menu autoplay via existing gesture-unlock mechanism, without duplicate loops.
- Captions default on. Use approved line timestamps and phrase splits at 13.97, 42.10, 62.05 and 70.34 seconds. Maintain safe lower-center placement, readable contrast, no label over faces; keep captions optional. Avoid changing visual crops to accommodate captions. Provide an accessible skip and reduced-motion mode; honor prefers-reduced-motion and existing settings. Reduced motion suppresses animated corruption and camera drift as in the renderer, without changing narrative timings. Avoid adding intense flashes.
- Dispose of animation loops, listeners, media playback, timers and decoding state on unmount/skip/completion. No stale callbacks, menu-theme duplicates or hidden canvas running during gameplay. Handle failed loads with a working skip/fallback to the menu rather than a dead end.

## Acceptance and regression

1. Render key frames against V5 at 0.45, 2.8, 19.54, 25.59, 50.7, 70.34, 83.26, 95.46, 97.25, 98.229 and 104.95 seconds. Use the actual final artwork and sound, never approximations.
2. Verify timing and caption alignment on a full audible playback, including title and fade. Ensure no added score or unrelated scene sound. Confirm muted/autoplay-blocked/replay paths and skip at startup, middle, final warning and title.
3. Validate normal end, skip, and double-click/race behavior all mount the actual menu exactly once. Ensure soundtrack starts once and fades correctly, and Begin Shift still performs its established camera/hand/latch transition and initializes the real game once.
4. Test reduced motion, captions on/off, keyboard navigation, load failures, route fixtures, return from both endings, and 1920×1080, 1366×768, 1280×720 and letterboxed viewport sizes.
5. Run typecheck, production build, existing unit/logic and campaign regressions. Add a focused browser test of intro flow using a base path and development/production builds. Inspect returned asset status and audio cleanup, not merely DOM visibility.
6. Deliver a concise integration report with file paths, tested behavior, any deviations and known unverified items. Await Creative Director approval before committing or pushing.
