# PH08 audio audit and sourcing

Base `4ecc9a8ca080328e3cfd6e63c9a2e80c7dfcbeff` on `main`. Scope covers the original GDD v1.8 §§10.1 and 16.2, the current room and menu implementations, and the approved PH07 pack. Existing worktree changes and production sound behavior were left in place. Candidate recordings live outside the runtime build.

## Asset decisions

The GDD lists 14 cues. Keep the existing electrical hum and per-character chatter, including the silent Officer text. The PH07 pack already covers chair scrape and the eight active cinematic cues. The **remaining 12 GDD cues** need recorded replacements. Footsteps and door sounds can share source recordings between the hallway and screening room, with separate edits for perspective and timing.

| Priority | Cue | Current behavior | Candidate and treatment |
| --- | --- | --- | --- |
| First | Stamp impact | Synthesized thud and noise at the existing ink contact frame | `stamp-impact.mp3` and the recorded stamp alternative. Isolate one firm stamp on paper over wood. Keep the onset at the ink frame and use the same material sound for both verdicts. |
| First | Stamp pickup | Short oscillator drop | `stamp-pickup-candidate.mp3` as a dry wood-contact test. Prefer a closely recorded lift of the same physical stamp as the impact if the book placement reads as a set-down. |
| First | Paper pickup | Synthesized tap and rustle when opening the pile | `paper-handling.wav` and `paper-pickup.mp3`. Cut a short lift with a board or folder edge releasing from the desk. |
| First | Paper rustle | The dispatcher aliases it to the pickup effect | `paper-handling.wav` and `paper-rustle.mp3`. Extract a lighter shuffle with less attack. Use only where the UI already moves between records or handles a sheet. |
| First | Notebook opening | Synthesized cover bump for notebook and handbook | `notebook-open.mp3` is the direct candidate. `notebook-cover-reference.wav` is a cover-contact alternative, useful for layering when needed. |
| First | Page turn | Paired noise bursts | `page-turns.wav` and `page-turn.mp3`. Use a dry single-page flip, with a slightly heavier variation for handbook spreads if they sound too similar. |
| First | Pin click | Synthesized metallic tick on an accepted pin command | `pin-click-candidate.mp3` and the industrial-switch WAV. Pick one quiet, short transient. Keep rejected or duplicate evidence actions silent. |
| First | Footsteps | Synthesized six-step sequence | `concrete-footsteps.wav`, `footstep-01.mp3` and `footstep-02.mp3`. Build a small dry set of heel and toe takes. Use the existing step schedule, then check contact against actual entrance and departure. |
| First | Door opening | Generated release and rising creak | `room-door-open.mp3`, `door-hinge.wav` and the metal hinge WAV. Trim or layer a latch release with a brief weighted swing. |
| First | Door closing | Generated swing, frame and latch | `room-door-close.mp3` is the strongest material match by description. The door-close WAV is an alternate transient. Mark contact at the closed-frame boundary and preserve the normal ending's existing close cue. |
| First | Chair scrape | Generated for ordinary departure; hallway blackout slot empty | Reuse the approved `public/assets/audio/ending/chair-scrape.ogg` for routine departures and the existing opening-blackout slot. Preserve the V9 hidden ending's silence at this cue. |
| Second | Ventilation | Filtered noise under an approved hum | `duct-ventilation.wav` or `ventilation-source.mp3`. Crossfade to a seamless loop and mix below the existing hum. Avoid layering a second prominent electrical fundamental. |
| Second | Fluorescent buzz | Scheduled oscillator transient | `fluorescent-buzz-source.mp3`. Pull a short excerpt and ramp its edges. Keep occasional, low and distinct from the steady hum. |
| Second | Mechanical room detail | Random synthesized relay, pipe and fan bursts | Use one restrained cut from the switch or latch recording, with a distant filtered footstep alternative. Keep enough silence around each event for room tone to remain the baseline. |

## Main menu and music

- `src/scene/menuAudio.ts` declares seven possible cues and its available-recordings list is empty. There is no live menu sound, despite the playback hooks. Add two approach footfalls from the dry set, a small handle movement from `menu-handle.mp3` or the lock WAV, the separate `menu-latch.mp3` transient on the hard-cut frame, and the existing PH07 chair scrape during the blackout. Preserve the door's closed silhouette throughout.
- Reuse the hum character if bringing room tone to the hallway. Add the quiet ventilation loop if needed. Use `distant-steps-source.mp3` only as rare corridor activity, filtered and lower than the player's own steps. Start the menu sound in response to an existing user gesture.
- Keep the approved PH07 CRT, telephone, impact, heartbeat and soundtrack. The GDD's opening broadcast and discovery drone exist as cue names only. The build has no broadcast scene and V9 specifies the hidden sequence's heartbeat and cut. Leave both music concepts out of this implementation pass. The screening room stays free of a continuous score.

## Suggested additions

1. A dry, mechanical **CALL switch** at accepted activation. The industrial-switch WAV and `call-switch-candidate.mp3` cover it. Use a short relay-like click at the desk and leave the actual doorway sounds to the arrival sequence. This is the highest-value new cue.
2. A quieter **folder set-down** and **stamp dock** using the existing paper and wood source material. Add them only on a committed close or visible return to the desk.
3. A short **pencil stroke** only if a visible journal-writing beat is approved. `pencil-optional.mp3` is ready for audition. Avoid adding this to ordinary paging or testimony delivery.

## Sourcing and integration handoff

- Collected [10 recorded CC0 WAV sources](../../art-reference/audio-audit/masters.json), [18 MP3 auditions](../../art-reference/audio-audit/auditions.json), and [one recorded CC0 postal-stamp MP3](../../art-reference/audio-audit/recorded-alternates.json). The recordings still need contact edits and in-game level checks. Use the Soundza previews for selection and obtain the full download or an equivalent recorded source for any that make the cut. A Soundza API credential was unavailable. [Soundza developer documentation](https://soundza.com/developers), [original CC0 stamp recording](https://freesound.org/people/abstraktgeneriert/sounds/213003/).
- Integrate through the current base-aware loaders. Keep the GDD's gesture unlock and existing global mute. Add decoded playback to existing cue sites before removing the associated procedural branches. Align stamp contact and latch cut first. Validate audible output, scene exits, restart, mute, reduced-motion paths and silence after the PH07 title cut.
- Preserve the fixture and rule ownership. Paper variants and optional new UI sounds are presentation decisions. Engine-driven departure and pin events can keep their locked IDs. No contract changes were necessary for the audit.
- The audit checks catalog metadata and confirms downloaded file signatures. No mix or gameplay listening pass was run. Await audio selection and integration approval before committing the reference pack.
