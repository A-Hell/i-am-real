# I am real. — PH07 final ending implementation assignment
Creative Director approval: **V9 locked**. This final brief supersedes earlier PH07 draft scripts, manual final-Continue behavior, chair-scrape cue, and per-subject reporting plans. Keep all other approved canon and production features.

## Objective and authority
Integrate both endings, their shared title, credits, aggregate performance report and return-to-menu behavior into the current production project. Use the supplied standalone V9 HTML as the authoritative visual, audio, timing and interaction reference, not as an iframe or a second app. Inspect current HEAD, working tree, shared contracts, owner scopes and newest handoffs before editing; the onboarding snapshot is not current live state. Preserve existing staged/uncommitted work. Coordinate gameplay/engine/contract changes with the Head Agent and Antigravity; do not invent or duplicate engine rules in presentation code. No commit/push without approval.

## Supplied package and organization
- `reference/I-Am-Real-PH07-Cinematic-Preview-V9.html`: final approved standalone visual reference. Keep outside public runtime assets (e.g. docs/art-reference/ph07/).
- `reference/PH07-CRT-Design-Proof.png`: approved **A — muted olive phosphor** (B is rejected).
- `runtime/audio/*.ogg`: runtime-ready approved original synthesized audio; place in an appropriate ending audio directory, e.g. `public/assets/audio/ending/`. Register clips in the live audio loader, use its existing base-URL convention, preload essential cues, avoid duplicate audio assets. Chair-scrape is included for reuse elsewhere only, not the hidden ending. Keep existing dialogue and room audio systems.
- `runtime/branding/ending-title.svg`: horizontal **I AM REAL!** with red boxy exclamation mark. Place with existing branding; do not use the stacked menu logo for the ending.
- `reference/hayes/{neutral,stern,desk-slam}.png`: exact approved replacement-art sources. Use current correctly integrated neutral/stern sprites; if the approved desk-slam is not already installed, place it at the proper existing character asset path. Preserve existing approved sprite registration; compare checksums or versioned references, never overwrite newer art blindly.
- `reference/placement.json`: art-space calibration and timing. `reference/audio-manifest.json`: durations and origin. Put reference material in docs, not the public build.

Approved existing room, door, chair, desk, walking sprites, dialogue components, fonts and main menu stay in place. Do not regenerate or bake gameplay text into artwork. No new scene location, telephone model, player portrait or character generation.

## 1. Hidden route — exact locked script and choreography
Only the existing free Project Continuity contextual inquiry triggers this route, including at zero inquiries. Reading or pinning classified records alone does nothing. Lock ordinary investigation/verdict immediately; Hayes has no completed verdict.

Dialogue (exact punctuation, words, speaker sequence):
1. Officer: What is Project Continuity?
2. Hayes: Put that down.
3. Officer: That's my number... That can't be... I—

Hayes remains seated neutral on the first line. When the player deliberately advances to his response, swap to the approved seated **stern** pose (not the standing pose). Start a quiet double-beat heartbeat, 65–76 BPM, with a subtle vignette. Officer's final line begins on the next deliberate advance. Hayes stays seated stern through "That's my number..." and "That can't be...". Increase heartbeat to 87–100 BPM.

The final Officer line types at ~34ms/character, with approximately 0.54s pause after the first ellipsis. **At the second ellipsis**, after "That can't be...", show the approved Hayes desk-slam pose and synchronize the heavy desk impact and moderate, ~4–6px, ~180ms decaying screen shake. No chair scrape. Lock him standing/leaning for the remainder; no seated blinking or breathing. Increase heartbeat toward 108–128 BPM. Briefly deepen the existing warm/olive vignette and pulse it subtly with heartbeat; avoid dramatic color shift, white flashes, or excess camera motion.

Hold approximately **0.45s from slam until the interrupted "I—" appears** (natural V9 timing: 12 extra 34ms ticks before final characters). The unfinished line remains in the dialogue box. **240ms after the full "I—" appears, immediately hard cut to the shared title.** No further line from Hayes. No final Continue control. Earlier lines retain player-paced reveal/Continue. If the player reveals the last line early, reveal through the second ellipsis, fire the slam exactly once, allow a brief reading beat (~750ms in V9), then append "I—" and hard cut. Reduced motion suppresses shake and pulses; preserve all informational beats and a readable last line.

No explicit fate, no guard/custody/reset scene, no explanation of Project Continuity. No normal CRT or phone sequence. Stop heartbeat and room ambience on the hard cut; never play confrontation music.

## 2. Normal route — exact locked script and choreography
Proceed only after Hayes receives a normal verdict, his corresponding reaction completes, and the existing departure is complete. Do not replace working departure choreography with the simplified HTML reference. Do not fire a second departure. Lock ordinary desk interactions for the ending, preserving the fixed room camera.

Timing relative to completed departure:
- 0–1.5s: empty room and ambient hum.
- 1.5–1.9s: CRT powers on; brief horizontal phosphor line expands vertically, muted olive display, restrained scanlines/glow. Existing CRT is off during ordinary gameplay.
- 1.9–4.4s: display the notification, with no camera move.
- 4.4–7.4s: play the supplied two-ring mechanical phone clip once.
- 7.4s: receiver pickup; start quiet telephone line loop.
- 7.8s: begin conversation using existing dialogue UI, caption chatter, no voices.

Live text inside the CRT glass:
SHIFT COMPLETE
Your service is appreciated.
Preserving Humanity.

Use supplied CRT proof A; preserve glass curvature and surrounding artwork. Approximate art-space rectangle (1326, 252, 150, 106) on 1672×941 master; calibrate against the live scene. Oswald Bold heading/footer; DM Mono body. Maintain readability without zooming or large overlay cards.

Exact dialogue:
1. Elizabeth: When are you coming home?
2. Officer: I'm about to leave.
3. Elizabeth: Long day?
4. Officer: Nothing out of the ordinary.
5. Elizabeth: We should go somewhere this weekend. Fishing, perhaps?
6. Officer: You know I hate fishing.
7. Elizabeth: I know, darling.

Use existing player-paced dialogue/typewriter for preceding lines; final line stops chatter upon completion, holds for **1.15s** to be read, then automatically hard cuts. No final Continue, goodbye, handset replacement, or camera movement. Stop room and phone audio at the cut. No sinister cue during fishing dialogue; affection remains sincere and unsettling only in context.

## 3. Shared title and audio transition
Immediately replace the room with black + the centered single-line **I AM REAL!** artwork (ivory serif uppercase, boxy red exclamation mark). No fade-out from the room. Play `title-impact.ogg` on the same frame. Stop ambience, phone line, heartbeat, chatter and ending scene cues; no overlapping obsolete loops.

- 0.0s: title appears instantly, title impact plays.
- 0.5s: type subtitle "Your claim is under review." at ~45ms per character.
- 0.85s: begin `ending-theme.ogg` at zero gain; fade up gently over ~5.2s. This is credits/report music, not confrontation music.
- 3.0s: title begins a 0.6s fade on black.
- 3.6s: scrolling credits begin, music continues without restart.

Respect mute/volume, browser activation and reduced motion. Decode/preload, stop all obsolete sources, prevent duplicate cue scheduling, and clean up timers/animations when returning to menu. Missing optional sounds fail gracefully. Do not substitute synthesized preview chatter/foley for already approved production sounds.

## 4. Shared scrolling credits
Black background, aged ivory typography, Oswald uppercase role labels and larger serif names. Target ~35 seconds, smoothly scrolling bottom to top. Discreet keyboard-accessible Skip Credits control; natural completion or Skip both complete credits once. Respect reduced-motion users (static scrollable list and Continue to report accepted). Keep soundtrack uninterrupted and quieter on the report.

Exact credit groups:
- GAME DIRECTOR — Armaghan
- CREATIVE DIRECTION · GAME DESIGN / NARRATIVE · ART DIRECTION · PRODUCTION — Armaghan
- PROGRAMMING & TECHNICAL IMPLEMENTATION — Hydrogen (AI development collaborator)
- ART & VISUAL ASSET CREATION — Astra, Sol (AI creative collaborators)
- THE TEAM — Armaghan, Ahmad, Dawood

Armaghan is the human project creator. Do not invent contributions for Ahmad/Dawood or other people. Include any required third-party acknowledgments under existing licensing policy before the last team group. Do not fabricate credits.

## 5. Aggregate performance report
Only after credits complete or are skipped. An out-of-world black/ivory interface as in V9, large accuracy percentage, three neutral rows: Total subjects processed, Correct classifications, Incorrect classifications. Single Return to Main Menu control. No grades, badges, per-person rows, identities, individual verdict correctness, missed evidence, or spoiler clues. No animated counters. Report fades in and waits indefinitely; music continues quietly.

Calculate from completed verdicts only, using engine-authoritative outcomes. Normal route typically 11, hidden route 10 (Hayes excluded). Incorrect = total - correct; accuracy = correct / total × 100; display up to one decimal without unnecessary trailing zero. Handle zero safely. V9 example stats are **illustrative**, not production data. Review existing post-shift projection/contract with Head Agent; do not expose or display per-subject results in the report UI. Any contract change requires coordinated approval.

Returning to main menu must stop soundtrack and all cues, clear presentation state, and safely reset the session exactly once via existing engine lifecycle. Menu restarts clean; no old dialogue or stale acknowledgments.

## 6. Engineering and acceptance checks
Implement natively with existing React/TypeScript, game store projections, transition guard contracts and scene assets. Consult current code rather than relying on historical PH05 phase labels. The old engine may enter hidden finale only after the original dialogue and normal credits immediately after departure; adapt with an explicitly approved engine/contract change if needed for revised PH07. Preserve the distinction between line completion, player advancement of earlier lines, event-driven cinematic cuts, credits acknowledgment and report gating. Use one acknowledgment per transition, including reduced-motion/skip/error fallback paths. Prevent duplicate clicks and stale session/transition callbacks.

Verify:
- All 11 ordinary cases and production main menu remain functional.
- Project Continuity remains free at zero, and reading/pinning alone never triggers.
- Exact revised three-line hidden dialogue, angry seated response, slam at second ellipsis, no chair scrape, heartbeat escalates and stops, split-second cut after I—, no final Continue, no Hayes verdict.
- Correct seven-line normal conversation, CRT notification only after departure, two rings, phone loop cleanup, no final Continue, automatic cut and no hidden effects.
- Both title paths use horizontal approved wordmark, timed subtitle, same-frame impact, smooth theme fade, no audio restart entering credits.
- Natural/skip credits complete once. Accurate aggregate report only after credits. No individual identities/incorrect rows or spoilers. Safe return to actual main menu and replay both routes.
- Keyboard controls, audio settings/mute, reduced motion and existing dev fixture routes. Check representative desktop/letterboxed resolutions and no missing assets.
- Run actual typecheck, production build, logic tests and targeted browser checks for both ending routes plus existing campaign regression. Report observed outcomes, file paths, remaining issues and any untested paths. No premature commit/push.

**Do not alter the existing approved main menu, narrative outside PH07, unrelated visuals, or gameplay contracts without explicit coordination. Do not regenerate artwork. No code from the standalone prototype is a substitute for actual production state.**
