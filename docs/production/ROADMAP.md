# I am real. — Production roadmap v1.0

**Owner:** Head Agent · **Final authority:** Armaghan (Creative Director)  
**Budget:** 72 elapsed hours from competition kickoff: 48 build + 24 QA/polish/release.  
**Status:** Approved for planning/publication; individual implementation tasks are released separately. See [progress tracker](PROGRESS.md).

## Operating model

A phase is a shared, demonstrable milestone, **not** an exclusive assignment to one agent. Each phase has a lead, separate Codex (visual) and Antigravity (gameplay) work packages, a head-agent review, and an exit gate. Run packages in parallel where they do not depend on unfinished interfaces. Do not begin a dependent package until its prerequisite is accepted. A phase deadline is a timebox, not permission to mark incomplete work done. Armaghan may authorize unaffected preparatory work or a revised schedule.

Read [AGENTS.md](../../AGENTS.md), [ownership](../integration/OWNERSHIP.md), [contract status](../integration/CONTRACT_STATUS.md), [asset map](../integration/ASSET_MAP.md), and [canon](../canon/README.md). The GDD v1.8 DOCX is authoritative for overall gameplay, worldbuilding, and records; [CHARACTER_DIALOGUE_CATALOGUE.md](../canon/CHARACTER_DIALOGUE_CATALOGUE.md) is the authoritative supplementary narrative specification for all eleven subjects' dialogue, inquiries, confrontations, fallbacks, special exchanges, and verdict reactions. Later approved revisions supersede earlier contradictory details. Any change to story, mechanics, schema, scope, or shared files requires a Head Agent decision; no agent may assume that abbreviated draft dialogue supersedes the recovered catalogue.

### Authority and ownership

| Role | Owns | Does not own |
|---|---|---|
| Head Agent | Task prompts, canon interpretation, shared contracts, acceptance gates, decisions, roadmap/status | Unilateral creative changes or submission |
| Codex | public/assets/, src/components/, src/scene/, src/styles/, src/App.tsx, tests/visual/, docs/handoffs/codex/ | Game rules, case schemas/data, engine/store, other agent files |
| Antigravity | src/engine/, src/store/, src/data/, tests/logic/, docs/handoffs/antigravity/ | Scene art, UI implementation, other agent files |
| Armaghan | Creative approval, shared push windows, final integration/release approval | — |

Controlled by explicit Head Agent approval: src/contracts/, docs/integration/, docs/canon/, docs/production/, package/lock/configuration, src/main.tsx. Shared file edits must be assigned to exactly one writer per task. A specialist may propose changes; never silently make them.

### Production invariants

- Build a fresh original game per canon; prototype source/design screenshots are references, not production code.
- One desktop-first 16:9 stage, proportionally scaled (1920×1080 UI reference; 1672×941 artwork registration converted consistently). Independent room, chair, subject, desk, props, document and UI layers, not a flattened scene. Keep approved identity, lighting, proportions and original HRA aged bureaucratic style; motto **Preserving Humanity**.
- Native HTML/CSS game text, evidence fields and dynamic documents. Use supplied fonts, paper, seals, rectangular verdict marks and schema. Do not use raster lettered previews as interactive documents; preserve IDs and actual authored values.
- Engine owns all rule enforcement and progression; presentation consumes approved selectors and commands. No dual stores, speculative adapters, or state mutation from presentation.
- Offline/static client, no runtime AI, backend, account system, save/resume or unrelated features. Never expose spoilers via intentional player-facing UI; client-side source inspection cannot provide secrecy.
- Player calls each subject; mandatory free intro; all case records upfront with HRA first; up to five shared paid ordinary inquiries, free replay and free unique confrontations. Persistent journal separate from per-case testimony. Two distinct pinnable evidence items, all three pair types, unordered unique pairs, scripted/fallback answers, no clue hints or automatic contradiction detection.
- Physical stamp verdict only on HRA Officer Final Determination, with cancellation before applying, irreversible once committed. Reaction → departure → wait for call. No instant correctness, no depiction of execution.
- Victor, Daniel and Simon optional narrative exchanges cost one inquiry each. Hayes's special contextual question is free even at zero and alone triggers hidden route; inspection/pinning cannot trigger it. Normal route is routine completion. Preserve ambiguity. No hidden ground-truth leaks, unfair moral certainty about inconclusive subjects, or premature scoring system.
- All gated release candidates must compile and work from a clean install. Main-only workflow per ownership doc; one authorized pusher at a time. Never force push. Agent reports, not promises, are evidence.

## Schedule

Hours are elapsed from kickoff, not calendar dates or an assertion work has begun. Existing integration checkpoints (H04/H16/H28/H40/H48) remain binding.

| Phase | Hours | Milestone | Accountable lead |
|---|---|---|---|
| PH00 | 00–02 | Repository & asset readiness | Head |
| PH01 | 02–04 | Shared interface lock | Head |
| PH02 | 04–10 | Layered scene & engine foundation | Codex / Antigravity respective packages; Head gate |
| PH03 | 10–16 | Subject lifecycle, dialogue & document shell | Head |
| PH04 | 16–22 | Complete investigation and physical verdict | Antigravity |
| PH05 | 22–28 | First-five-case playable baseline and onboarding | Head |
| PH06 | 28–34 | Expanded cast, journal and world documents | Antigravity |
| PH07 | 34–40 | Hayes and both ending routes | Head |
| PH08 | 40–44 | Presentation completeness & asset/audio integration | Codex |
| PH09 | 44–48 | Full build acceptance & feature freeze | Head |
| PH10 | 48–56 | End-to-end playtesting and critical bug fixes | Head |
| PH11 | 56–64 | Visual/UX polish and gameplay hardening | Codex |
| PH12 | 64–68 | Regression, performance, release candidate | Head |
| PH13 | 68–72 | Submission / contingency | Armaghan |

The lead coordinates the milestone; it does not gain ownership of other files. All gates require Head Agent acceptance and Armaghan approval of pushes.

## Detailed phase specifications

### PH00 — Repository & asset readiness (H00–02)
**Prerequisite:** published starter repository on main. No gameplay implementation.
- **Antigravity:** SETUP-01: verify Node/npm, create lockfile only if explicitly delegated, install dependencies, run typecheck/build/dev smoke check, check schema/content inventory and report exact errors. Do not push until approved.
- **Codex:** verify own clean clone, existing sprites, props, fonts, paper/seals and document asset patch availability; list missing or mismatched assets, dimensions, alpha and reference locations. Verify required document templates/references are either available or accounted for; no need to recreate missing art without assignment.
- **Head:** reconcile setup reports, package-lock ownership, document patch status and asset inventory, confirm clean main and approved baseline. Coordinate one lockfile/asset patch push at a time.
- **Gate:** lockfile committed, npm ci succeeds in both clones, typecheck/build/dev smoke succeeds; document source/reference availability and missing assets recorded; handoff reports include SHA. If blocked, stop implementation rather than improvise.

### PH01 — Shared interface lock (H02–04)
**Prerequisite:** PH00 setup gate; drafts may be reviewed earlier read-only.
- **Head:** author contract specification and approved TypeScript definitions with explicitly assigned single writer; lock IDs, case schema, document field mapping including repeatable rows, inquiry and pin models, commands/selectors, transition state, animation acknowledgements, event/asset keys, and fixture strategy. Specify which state is gameplay-owned versus purely local view state. Reconcile safe fallbacks, non-gameplay settings and display coordinates.
- **Antigravity:** review rule semantics, command guards, event replay/idempotency, document/evidence validation and deterministic fixtures. Propose changes only until approved.
- **Codex:** review interaction API, read-only presentation projections, animation lifecycle, coordinate transforms, pointer mapping, image registration and document templates. Propose changes only until approved.
- **Gate H04:** approved and committed contract revision, both agents acknowledge exact SHA/types and asset path conventions, no unresolved conflicts. No speculative gameplay/UI store implementation until lock.

### PH02 — Layered scene & engine foundation (H04–10)
**Prerequisite:** contract lock.
- **Codex:** generate clean room without furniture, separate chair and desk foreground, door overlay only if needed; register against 1672×941 composition and scale to stage. Compose room → chair → subject → desk → props → interface; verify hand/desk occlusion and use existing individual objects. Build fixed stage, inspectable hotspots/hover and scene fixture; publish manifest/path geometry and screenshots (all assets independent). Keep existing approved character art unchanged.
- **Antigravity:** implement deterministic state/store and command/selector boundary, fresh session + first subject fixture, lifecycle states and guards, document/testimony read model and validation foundation. No direct UI changes; isolate logic tests.
- **Gate:** fixture room and engine each independently testable; correct registration across viewport sizes, independent asset layers; typecheck/build, pure transition tests and asset path checks pass.

### PH03 — Subject lifecycle, dialogue & document shell (H10–16)
**Prerequisite:** PH02 outputs.
- **Codex:** subject arrival/departure, seat/expression/blink layer, call control, dialogue UI (captions, categories, Back/Return), notebook shell, physical pile and focused inspection shell; page arrows/count, HRA first, HTML/CSS template renderer skeleton. Animation completion sent via agreed command; a missing animation cannot visibly strand the game state.
- **Antigravity:** call → arrival → mandatory intro → free investigation, deterministic delivery/ack guards, free intro and question replay, generic/context inquiry model and budget (ordinary ten bank, five paid max); populate fixture with stable IDs, all records upfront, testimony updates. Reject invalid or stale commands and duplicate input.
- **Gate H16:** fixture can be called, introduced and inspected; dialogue and remaining inquiries accurate; intro free, replay free, budget never negative, contextual prompts attached to correct documents with neutral ~1-second reveal, no automatic hints. Engine/UI independently testable and connected where complete.

### PH04 — Complete investigation & physical verdict (H16–22)
**Prerequisite:** PH03 interface/lifecycle.
- **Codex:** native document layouts with selectable fields, notebook testimony and persistent journal tabs, two-item pin tray with remove/replace, Enquire control, display responses. Physical green/red rectangular stamp pickup/follow cursor, Escape/right-click cancellation and HRA target; press motion/ink/reaction/departure. Interface never decides whether a pair/verdict is valid.
- **Antigravity:** stable document-field/testimony IDs, max two distinct pins, all pair types, normalized unordered pair keys and once-only confrontation, free Enquire, recorded responses and character fallbacks, reset/clear rules. Validate HRA destination, after-intro guard, one irreversible verdict, lock interactions during reaction/departure; wait for next call. No score feedback.
- **Gate:** first two cases support whole loop start-to-finish, both verdict types, invalid targets and cancel, free unique pair in either order, duplicate and same-item rejection, pin persistence and cleanup, no budget/transition exploits. Build + logic + visual interaction checks.

### PH05 — First-five playable baseline / onboarding (H22–28)
**Prerequisite:** PH04 vertical slice. This is protected minimum scope.
- **Antigravity:** author/validate Mara Ellis, Elias Ward, Walter Finch, Nora Vale, Victor Hale against `CHARACTER_DIALOGUE_CATALOGUE.md` and GDD §12 (preserving non-conflicting GDD rules/refinements), including all 15 records, 50 generic questions, relevant contextual inquiries, evidence paths, fallbacks and verdict reactions; Victor's optional exchange. Flag any dialogue or evidence-mapping discrepancies for Head review. Tests for each case's intended evidence and consistent comparisons; no assumption that identity always has a conclusive tell.
- **Codex:** connect first five character sprites, expression/pose keys, all required document templates and portrait fields where specified, notebook/handbook readable HTML/CSS, clear non-spoiler onboarding and desk navigation. Use supplied induction handbook and approved institutional branding; no forced tutorial or highlighted solutions.
- **Gate H28:** run five complete cases without reload, progression and per-case resets, persistent journal, actual document values/IDs and accessible evidence, no placeholder critical content. Confirm onboarding with a fresh player/tester, or mark unavailable. First-five end-of-slice test harness is not a new canonical ending.

### PH06 — Expanded cast, journal & world documents (H28–34)
**Prerequisite:** five-case gate. Prepare independent approved assets earlier only if explicitly assigned.
- **Antigravity:** add Daniel Park, Adrian Voss, Clara Bennett, Simon Crowe, Rajiv Sharma in canonical order (v1.8 supersedes old Peter references). Author and validate full banks, prompts, pairs, reactions and exact document values from `CHARACTER_DIALOGUE_CATALOGUE.md` and GDD v1.8. Daniel recognition and Simon missing-friend exchange each cost one inquiry. Preserve exact fishing-memory wording, handler/identity hints, no extra conclusive evidence for Rajiv. Use approved Simon printed blog article, not a new external archive/search system.
- **Codex:** integrate matching expanded sprites and portrait/reference art; implement remaining live document variants including Simon's printed blog (THE UNFILTERED TRUTH — ENTRY 047), journal pages, institutional details, approved seals and authentic typography. Where template data is missing, request it rather than invent content.
- **Gate:** cases 06–10 pass schema and individual playable loop checks, optional narrative dialogue is optional and single-paid, journal remains persistent, no art identity drift, approved text preserved. All 10 playable in order.

### PH07 — Hayes & endings (H34–40)
**Prerequisite:** PH06, approved exact classified records and finale.
- **Antigravity:** implement case 11 Arthur Hayes and all six records including three classified documents, ordinary inquiries and verdict, free special question “What is Project Continuity?” even at zero inquiry balance. Special trigger alone disables ordinary flow, plays sequence once, leaves no Hayes verdict; normal departure ends shift. Validate both paths independently of previous verdicts. Keep any out-of-fiction report limited to completed cases and pending separate scoring approval.
- **Codex:** render classified Project Continuity, handler assignments and five-officer observation packet with readable HTML text and record pinning; Hayes standing, chair scrape, pause, abrupt hard-cut black/title/credits; normal ending presentation separately. Reuse approved stand sprite and simple timing; no custody scene, no explicit identity reveal.
- **Gate H40:** full eleven-subject integrated game, both routes runnable, free special question at zero, reading/pinning alone harmless, repeat trigger blocked, normal ending and hidden cut distinct. No accidental title/credits/report spoilers. Build and end-to-end smoke pass.

### PH08 — Presentation completeness & asset/audio integration (H40–44)
**Prerequisite:** PH07; avoid reopening rules.
- **Codex:** complete remaining required template visuals, startup/menu and ending screens, final overlays, loading and interaction feedback, consistent Oswald/DM Mono and approved paper/seals/stamps. Add licensed or self-made room ambience, chatter, paper, pin, stamp, doorway/footsteps and ending sound; browser gesture unlock/volume control, credits/licenses. Prioritize clarity and atmosphere over costly cinematics. No runtime AI.
- **Antigravity:** check full content validation (target 11 subjects / 37 records / 17 template types), all referenced assets and expression/transition IDs, event consistency for audio, state reset/restart. Implement only already-approved game behavior and settings interfaces in owned files.
- **Gate:** every required core interaction/record renders without broken asset or unreadable text; audio respects browser/volume controls; game playable with audio disabled; no unlicensed assets or unsanctioned feature.

### PH09 — Full integrated build & feature freeze (H44–48)
**Prerequisite:** PH08.
- **Both:** run clean install, typecheck, build, relevant test suites, production preview/smoke. Antigravity fixes owned rule/data bugs; Codex fixes owned interface/render bugs. Head verifies all phase handoffs, canon, all 11 subjects, all 37 records and both routes; log measured playtime and known limitations. Armaghan approves freeze SHA and fallback decision if full target fails.
- **Gate H48:** complete playable static build from main, stable start-to-ending flow(s), no critical blocker, unresolved issues categorized. Freeze feature scope and interfaces. If expanded content jeopardizes stability, Head/Armaghan explicitly choose scope reduction; never release silently truncated or pretend it is the full storyline.

### PH10 — End-to-end playtest / critical bugs (H48–56)
**Prerequisite:** PH09 freeze decision.
- **Head/Armaghan:** test normal and hidden routes, fresh-player onboarding, zero inquiries, replay, all pairs, late verdict, cancel, fast repeated clicks, resize, browser refresh/restart, muted audio, missing asset fallback. Log reproduction, expected/actual, SHA, severity, role and retest result.
- **Antigravity:** fix crashes, illegal transitions, incorrect budgets, evidence/data mismatch and ending problems; add regression tests.
- **Codex:** fix unclickable props, layering/hit-testing, clipped documents, illegible fields, animation stalls, audio and visual blocking issues; screenshot before/after where appropriate.
- **Gate:** P0 (crash/blocked route/data-loss) and P1 (wrong core behavior/major usability) fixed or explicitly block release; verified retests. No scope expansion.

### PH11 — UX polish & gameplay hardening (H56–64)
**Prerequisite:** blockers addressed or tracked with explicit recovery plan.
- **Codex:** consistent composition, restrained analog texture and motion, blink edge cases, paper/ink placement, font contrast, readable focus/hover, reduced motion where practical, desktop scaling, audio mixing and transitions. Preserve canonical composition; no new locations, extra features or gratuitous distortion.
- **Antigravity:** edge-case regression, repeat/restart reliability, ensure state and named event boundaries stable. Fix verified bugs and validate approved draft dialogue revisions only.
- **Gate:** visual comparison with approved assets, no readability regressions, both endings pass after polish; all medium issue decisions documented.

### PH12 — Regression, performance & release candidate (H64–68)
**Prerequisite:** PH11.
- **Codex:** production asset weight/load checks, no missing images/fonts/audio, different desktop sizes and supported browser smoke, no memory-heavy effect surprises; optimize only with tested visual equivalence.
- **Antigravity:** final schema/content/logic tests, complete normal/hidden replay, command guards, clean production build; check no unintended debug controls or developer-only presentation leaks.
- **Head:** compare release candidate against GDD, approved changes and freeze SHA; review remaining risks, README run instructions, credits/licenses and deploy requirements.
- **Gate:** accepted immutable candidate commit on main; clean npm ci/typecheck/test/build and dist preview results; known issues listed. No P0/P1 waiver without explicit Armaghan decision.

### PH13 — Release / contingency (H68–72)
**Prerequisite:** accepted release candidate.
- **Armaghan/Head:** authorize hosting/submission, verify submission requirements and player-facing URL, package source/build/screenshots/credits as required. Static deployment must use npm run build and dist/ as appropriate. Do not publish internal canon or spoiler materials as public runtime assets.
- **Both agents:** on standby for reproduced release-blocking fixes only; no discretionary changes, no new features. Any approved hotfix gets a new candidate SHA and rerun of affected checks plus smoke of both routes.
- **Gate H72:** final playable deployment/submission verified by Armaghan, exact candidate SHA recorded, route smoke on hosted build, known limitations and fallback/recovery instructions recorded. No claim of submission without confirmation.

## Handoff and integration protocol (every task)

1. Head Agent issues a task ID (e.g. PH03-C01 or PH03-A01), exact base SHA, inputs, allowed directories/files, outputs, tests, dependencies and stop conditions. Do not start just because a future roadmap item is visible.
2. Start from separate clean clone of main and synchronize per OWNERSHIP. Never share a working directory. If contract is unclear, propose a small change with both consumers impacted; wait for decision.
3. Deliver small scoped local commits; keep incomplete changes off main. Run applicable checks. Record evidence, not fabricated passing tests.
4. Submit handoff under owned docs/handoffs/ directory using existing template. Include task ID, base/current SHA, changed paths, contract revision, outputs, test commands/pass/fail/not run, screenshots or fixture where applicable, blockers, and next dependent step. A specialist does not mark a phase accepted.
5. Armaghan coordinates exclusive push window. Fetch/rebase unpublished local commits onto latest main; rerun affected checks, stop on conflicts, unexpected file ownership changes or failing checks. Push only with approval. Next agent pulls accepted changes. Never force-push.
6. Head validates combined deliverables and records phase gate (accepted/blocked/rejected) plus accepted SHA in PROGRESS. A gate failure gets a small targeted repair prompt, not a broad rewrite.

## Scope and schedule recovery

- P0: crash, cannot progress or complete release route, corrupt session. P1: incorrect rules/evidence, impossible interaction, illegible essential evidence or major performance/compatibility. P2: cosmetic/minor usability. P3: stretch polish.
- Protect first five complete, stable cases and the core interaction loop first. Target full eleven and two endings. The first-five baseline alone is not the full narrative; any shortened release must be explicitly designed/approved and accurately described.
- Cut expensive animations, extra ambiance/music, optional visual embellishment and other nonessential polish first. Do not cut core evidence, inquiry constraints, required document readability or reliable transitions.
- Any change to approved lore, case count, ending, scoring, ownership or contract must be recorded with rationale/impact; never self-authorize from a deadline.
- H48–72 is exclusively testing, bug repair, polish and release; no speculative new game features. Keep final H68–72 as contingency.
