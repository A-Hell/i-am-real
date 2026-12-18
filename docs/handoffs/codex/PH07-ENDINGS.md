# PH07 cinematic endings

Base `d8bf268891f997b8e0df4cf4ce0c07ede64882c1` on `main`. V9 and the Creative Director’s Lead Developer credit instruction govern this pass. No commit or push. The pre-existing staged PH06 handoff and screening-room changes were preserved.

## Implementation

- `src/components/EndingSequence.tsx` and `src/styles/endings.css` bring both V9 sequences into the game. The normal sequence begins on the final departure acknowledgment, with the CRT and phone timed relative to that boundary. The hidden sequence uses the existing Project Continuity trigger and authorized three-line engine script. Its final typewriter controls the two pauses, the desk contact and the automatic cut.
- `src/App.tsx` mounts ending presentation from the existing store projection and restores the real menu through one `restart_session` command. `InterrogationScene.tsx` exposes the already registered Hayes slam pose. `DialoguePanel.tsx` adds the optional readability hold for the final phone line. `MainMenu.tsx` passes the existing volume selection to the ending clip mix.
- `src/scene/endingAudio.ts` decodes the supplied clips into the existing shared Web Audio context and master mute. `src/scene/audio.ts` groups room ambience so the hard cut can silence its loops and residual mechanical sounds at once. Each route releases its own cues at the cut. The title impact plays at the cut, and one theme source fades in, continues across credits, and drops in level for the report.
- The credits list Armaghan as Game Director and Lead Developer and retain V9’s other groups. The report consumes the engine’s completed-verdict totals, handles zero and displays only aggregate results. Reduced motion omits the shake and heartbeat pulses and uses static scrollable credits.
- Authorized engine changes are in `src/data/hayes.ts`, `src/engine/reducer.ts` and `src/engine/devTools.ts`. They update the hidden exchange and remove its legacy chair-scrape cue. Existing session, playback, finale and credits acknowledgment types remain in use. No shared contract files changed.

## Assets

- Approved wordmark at `public/assets/branding/ending-title.svg`. The nine supplied Ogg files are in `public/assets/audio/ending/`. The supplied chair scrape is retained for reuse outside PH07. The hidden route never plays it.
- V9 HTML, CRT proof A, placement and audio manifests, and the full brief are in `docs/art-reference/ph07/`, outside the production bundle. All three installed Hayes sprites matched the kit’s SHA-256 checksums. No sprite replacement or artwork generation was needed.

## Verification

- `npm.cmd run typecheck`, `npm.cmd run build`, and `node tests/logic/run.mjs` passed. The logic suite covers all 15 tests, including free zero-balance access, pinning without triggering, stale acknowledgments and completed-verdict report gating.
- Edge `--endings` covered the ordinary Hayes departure, the 1366 × 768 CRT and seven phone lines, no final Continue, and the horizontal title and subtitle. It also covered the hidden route on a letterboxed 1600 × 800 viewport, including the stern pose, timed desk contact, interrupted line, early reveal, muted playback and reduced motion. Both skip and natural credit completion reached the aggregate report and reset to the actual main menu. The ending tests seed prior verdict history for targeted replay. The campaign test covers the complete ordinary shift.
- Edge decoded all eight PH07 cues used by the endings. The harness verified non-silent output in the live Web Audio graph during ringing, muted output at the title, the timed ring and pickup, the phone loop stopping at the cut, hidden heartbeat and impact cues, and a single theme source per route. Audio was measured in the browser. No physical-device listening pass was run.
- Edge `--campaign` passed all 11 subjects, 22 arrivals and departures, 37 records and 17 templates. `--main-menu` passed the existing resolution, keyboard, opening, reduced-motion and fixture checks.
- Run the ending verification with `node tests/visual/capture-foundations.mjs http://127.0.0.1:5210/ --endings` against Vite. It prints the temporary capture folder. Reviewed frames from this pass include the [CRT](C:/Users/ah/AppData/Local/Temp/iar-ph07-WwNWuz/normal-crt.png), [title](C:/Users/ah/AppData/Local/Temp/iar-ph07-WwNWuz/title.png), [aggregate report](C:/Users/ah/AppData/Local/Temp/iar-ph07-WwNWuz/normal-report.png), and [desk slam](C:/Users/ah/AppData/Local/Temp/iar-ph07-WwNWuz/hidden-desk-slam.png).

## Follow-up

The locked integration document and the shared fixture still describe the older hidden chair-scrape cue. Head Agent can update those references to reflect V9. Review the presentation and audio mix before authorizing a commit.
