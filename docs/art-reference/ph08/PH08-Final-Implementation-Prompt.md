# I am real. — PH08 final audio implementation assignment

Creative Director approvals: Orders 01–05, main theme B (Preserving Humanity), and explicit removal of chair scrape. This document supersedes earlier audio audit suggestions where they conflict. No new narrative, gameplay mechanics, or additional soundtrack cues are authorized.

## Objective and authority

Integrate the approved recorded sound effects and menu theme into the present production project. Inspect current HEAD, working tree, contract owners and latest handoffs before editing. Audit baseline was `4ecc9a8ca080328e3cfd6e63c9a2e80c7dfcbeff`; do not assume it is current. Preserve local/staged work. Coordinate engine-driven changes with the Head Agent and Antigravity. No commit/push without Creative Director approval.

## Asset placement and rights

- Copy only `runtime/audio/ph08/` into `public/assets/audio/ph08/` or equivalent existing base-aware runtime hierarchy. Retain consistently named files and register through the existing loader; deduplicate equivalent assets. Do not ship demo HTML, source manifests, audition recordings or development references in the public bundle.
- `asset-manifest.json` identifies every selected take, its recorded source, treatment, duration, contact timing, SHA-256 and loop flag. CC0 source designations come from Codex's supplied source audit. Respect the source licenses; retain documentation and credits where appropriate.
- `reference/I-Am-Real-PH08-Final-Menu-Audio-Reference.html` combines the approved menu visuals, selected audio and original main theme. It is a private presentation reference, not an iframe or production route. Actual production room/menu state and accessibility handling take priority; do not copy demo game placeholder.
- Reference audition boards are project-only. Some contain Soundza previews which are NOT authorized runtime masters; never extract their media for public deployment. Do not include the source preview files in the production bundle.
- Main theme is original composition and original procedural instrument synthesis, with no third-party music or sample libraries.

## Locked selection and behavior

### Desk
- Stamp impact B (postal stamp main transient); same sound for both verdicts, aligned precisely to ink-contact frame. Do not play at verdict button down if contact is later.
- Stamp pickup V2 C: short, soft and light; visible lift. No extra repeated dock cue unless existing asset motion warrants it and creative approval is obtained.
- Paper pickup C and paper rustle B, distinct cues, only on accepted record movement.
- Page turn C, dry single flip. No chatter or UI tick on every frame.
- Notebook opening A, pin click A, CALL hard mechanical keypress: see pending sources below. Only accepted pin/CALL events play. Rejected or duplicate actions silent. CALL must sound like a heavy mechanical keyboard key press, NOT an industrial relay.
- Preserve existing electrical hum, per-character chatter, silent Officer text and normal dialogue system.

### Movement
- Subjects B: heavier concrete set (six individual variants).
- Officer A: restrained concrete set (two individual variants).
- Do not play a fixed pre-recorded six-step sequence. Use the existing animation/contact schedule. Each supplied step is ~425 ms with contact peak near 75 ms from start; schedule pre-roll when appropriate or trim leading pre-contact region if needed. Variation should avoid immediate repeated takes; per-step attenuation follows distance and perspective, approach louder and departure receding. Menu uses two footsteps on approach only.
- **Chair scrape is removed everywhere.** Do not play `chair-scrape.ogg` or synthesize equivalent scrape for normal departures, opening blackout or any ending. Leave PH07 pack intact on disk if referenced elsewhere, but disable all relevant runtime cue dispatches. Hidden ending was already silent at this cue. Do not invent a replacement.

### Door
- Opening C: weighted metal hinge and short latch release. Align with existing opening animation.
- Closing B: controlled frame contact; source main impact is ~120 ms after clip start. Align precisely to closed-frame boundary, including Hayes normal ending departure. Do not double-fire it.
- Menu handle C: compact movement during grip rotation. Menu latch C: main transient ~70 ms after file start; play/preroll or trim so the audible latch is on the hard-cut frame.
- Menu door stays CLOSED throughout approach and grip. No door swing sound in menu. Blackout is driven by approved camera choreography, not by audio completion/timer. No chair scrape at blackout.

### Atmosphere
- Ventilation B: muted distant duct loop. Keep low under the existing electrical hum; avoid a second prominent electrical fundamental. Respect gain settings.
- Distant footsteps B and mechanical detail A: rare, low, irregular, no competing rhythmic patterns. Start menu illustrative cadence at ~6–8 seconds for distant steps, ~11–15 seconds buzz, ~19+ seconds mechanism, then irregular wide spacing; actual gameplay scheduling should be more restrained if necessary. Stop on scene exit.
- Fluorescent buzz A (pending authorized source): brief, rare and subtle. Silence is preferred over conspicuous or frequent transient.
- No fog changes, visual lighting changes, or added room score. The continuous screening room remains free of music.

### Main theme
- Preserving Humanity (main theme B), 90 seconds, 64 BPM, D minor; `runtime/audio/ph08/music/main-theme-preserving-humanity.ogg`.
- Start after first supported user gesture, with a gentle ~1.2s fade-in, loop in menu idle and settings/credits dialogs without restart. Keep music under interaction SFX; use existing master/music gain conventions or extend presentation-owned sound settings only if approved. Use the actual asset, not an oscillator recreation.
- Begin Shift starts an approximately 1.5s musical fade, complete by the grip movement. Footsteps, handle and latch remain clearly audible; hallway ambience cuts at blackout, latch remains audible. No menu music carries into the screening room. No chair scrape or extra title sound in menu.
- Return to main menu resets phase and returns to a fresh theme fade-in. Avoid overlapping nodes, duplicate loops, or stale timers. Reduced motion path must use actual shortened choreography and align fades appropriately, not wait for full visual timing.
- Existing PH07 ending soundtrack, heartbeat, desk slam, title impact, CRT and telephone cues remain untouched. Stop room sounds at PH07 title cut and preserve the approved title/credits fade choreography. No intro broadcast music or discovery drone in this pass. Score the future intro only after its storyboard is approved.

## Four approved takes still requiring full authorized recordings

Do not treat these as omitted by Creative Director or replace with arbitrary alternative recordings. Do not embed any supplied Soundza audition in production. Obtain authorized full source or present a matching replacement for approval:

1. Notebook opening A: https://soundza.com/sound/book-open
2. Pin click A: https://soundza.com/sound/mouse-click-short
3. CALL switch hard keyboard press, CC0: https://freesound.org/people/bigmonmulgrew/sounds/378085/ (bigmonmulgrew, mechanical key hard.wav)
4. Fluorescent buzz A: https://soundza.com/sound/fluorescent-bulb-buzz (short equivalent to approved 5.4–6.65s preview excerpt)

Record license/provenance and exact edited file in the manifest before shipping. For sources which cannot be obtained, report a blocker and retain existing approved behavior for notebook/pin/buzz temporarily rather than deploying audition media or unapproved sound substitutions. CALL remains unimplemented/silent until its approved recording is available. Chair scrape remains absent regardless of pending downloads.

## Integration
- Reuse existing base-aware audio loaders and scene/event dispatchers, decode/preload short contact cues, respect gesture-based unlock, existing global mute, audio/volume setting and accessibility controls.
- Use existing engine events/locked IDs without changing gameplay rules. Do not introduce parallel event engines. Presentation owns variants, attenuation and audio asset resolution. Preserve all current fixture routes, engine acknowledgments and PH07 behavior.
- Add replacement playback to existing cue sites; only remove corresponding procedural branches once a licensed runtime asset is available. Exception: remove chair scrape playback now. Keep current hum/chatter without duplicated source.
- Maintain reference documents outside public output. Do not alter approved artwork, main menu visual design, title treatment, dialogue, endings, or existing art registration.
- Keep sound gain restrained; audition levels are not proof of final in-game loudness. Mix in actual scenes, avoiding clipping, excessive low-frequency buildup or loud repetitive paper clicks. Use a functioning browser/audio output for final listening checks.

## Verification and acceptance criteria
- All 21 included OGG assets resolve with base-aware URLs in dev and production; source license documentation retained. No preview media in public build. Report the four pending sources separately until resolved.
- Stamp matches ink contact, ordinary pin/CALL accepted only, notebook/page/paper differentiated. No per-frame duplicate sound.
- Six subject variants and two officer footfalls align to visible contacts, no fixed timeline. Door close impact at closed-frame boundary; handle and latch aligned to menu grip/cut; door never opens in menu.
- No chair scrape in ordinary departures, menu blackout or endings.
- Ventilation loops without seam, background rare effects do not overwhelm conversation, approved hum and chatter intact.
- Main theme loop is continuous under idle menu, starts after gesture, fades out on Begin Shift before grip, never overlaps actual screening room or PH07 music. Replay/return works with mute and reduced motion.
- No stale sound/timers after scene exit, app restart or title cut. No changes to verdict logic or normal/hidden ending route rules.
- Run typecheck, build, logic regression, existing browser menu/ending/campaign checks. Verify audio using actual audible browser output at representative desktop sizes and production base path. Report exact timing and mix adjustments plus blockers; do not claim listening verification merely from decoded file signatures.
- No commit/push until Creative Director approves integration report.

## Implementation handoff
The Creative Director approved all sound selections and the 90-second main theme direction. The integrated final menu preview is a newly assembled reference requiring in-game listening calibration; source files were decoded and reference JS checked, not live browser-auditioned. New intro music and lore intro are deferred.
