# Shared Contracts — *I am real.*

**Status:** `FINAL DRAFT — awaiting lock`  
**Presentation-facing entry point:** [src/contracts/index.ts](file:///d:/Codes/Hackathon/i-am-real/src/contracts/index.ts)  
**Engine-only authoring & snapshot module:** [src/contracts/authoring.ts](file:///d:/Codes/Hackathon/i-am-real/src/contracts/authoring.ts) (excluded from `index.ts`)  
**Typed test/example fixtures:** [src/contracts/fixture.ts](file:///d:/Codes/Hackathon/i-am-real/src/contracts/fixture.ts) (imported explicitly; excluded from `index.ts`)

All contract modules are pure TypeScript with zero React or Zustand dependencies.

---

## 1. Module Structure

| Module | Audience | Purpose |
|---|---|---|
| `src/contracts/ids.ts` | Shared | Canonical IDs (`SubjectId`, reconciled 10-key `GenericQuestionId`, `EvidenceId`, `DocumentRowId`, `UnorderedPairKey`, `SessionId`, `PlaybackInstanceId`, `TransitionId`, `AudioEventId`). |
| `src/contracts/assets.ts` | Shared | Stage coordinates (`1920x1080` UI / `1672x941` master art), per-subject `CharacterSpriteStateFor<S>`, local eye-overlay blink policy, `KeyedAudioEvent`, `DocumentPortraitSlot`, `PresentationAckKind`. |
| `src/contracts/documents.ts` | Shared | Normalized schema (`NormalizedDocumentTemplateSchema`) for all 17 templates including `observations` report columns, `FieldPresenceStatus` (`present`/`empty`/`omitted`), `issuer`, `priorVerdict`, persistent `rowId`, and cell-level `evidenceId`. |
| `src/contracts/case.ts` | Shared | Player-facing `DialogueLine`, `EvidenceLocation`, `PinnedEvidenceView`, `TestimonyEntry`, `JournalEntry`, single `QuestionOptionView`, and nullable `PostShiftReport`. |
| `src/contracts/authoring.ts` | Engine-only | `CaseAuthoringRecord`, `GameplayStateSnapshot`, `CanonicalDocumentRecord`, `DialogueSequence`, `ConfrontationOutcomeKind`, `NarrativeEventId`, and `JournalEntryDefinition`. |
| `src/contracts/lifecycle.ts` | Shared | `GamePhase`, `VerdictHistoryEntry`, and `PresentationLocalState` ownership boundary. |
| `src/contracts/commands.ts` | Shared | `GameCommand` with `sessionId` + `playbackInstanceId` + `expectedLineId`, `expectedPairKey`, `sessionId` + `transitionId`, and `CommandRejectionReason`. |
| `src/contracts/selectors.ts` | Shared | `GameViewProjection`, `AvailableInteractionsProjection`, `PinTrayProjection.canEnquire` (sole Enquire authority), and `GameStoreAdapter`. |
| `src/contracts/fixture.ts` | Test/Example | Typed fixtures (excluded from `index.ts`) for repeatable rows, zero-balance replay/special prompt, pre-impact stamp cue, hidden finale cue, and post-shift report. |

---

## 2. State Ownership & Subscription Semantics

### Store Adapter (`GameStoreAdapter`)
- Presentation reads `getView()` and subscribes via `subscribe(listener)`.
- Every accepted `GameCommand` atomically publishes one updated `GameViewProjection`.
- `CommandResult.debugMessage` is internal diagnostics only and must never be rendered as player-facing copy.

### Gameplay State (Antigravity)
- `sessionId`, `phase` (`GamePhase`), `caseIndex`, `currentSubjectId`
- `inquiriesRemaining` (`5` per subject), `answeredQuestionIds`
- `testimony` (case-local; resets between subjects) and `journal` (persists across shift)
- `activePinIds` (0–2 distinct `EvidenceId`s), `confrontedPairKeys`, `committedVerdict`, `stampImpressionVisible`, `verdictHistory`
- `pendingTransition` (`TransitionId` + `PresentationAckKind`)
- `endingTriggered` and post-credits `PostShiftReport`

### Presentation State (Codex)
- `focusedDocumentId`, document cycling index, `activeOverlay` (`handbook-open` / `notebook-open`), `notebookTab`
- `heldStamp` (pickup and right-click/Escape cancellation before HRA application)
- `hoveredTargetId`, `typewriterRevealedChars`, `typewriterComplete`
- `isAudioMuted`, `audioVolume`, ambient audio loops, and local eye-region blink overlays

**Overlay & Reset Boundaries:**
- Opening handbook, notebook, or inspecting documents does not change `GamePhase`.
- While `phase === 'awaiting_call'`, handbook and personal journal remain accessible (`canOpenHandbook`, `canOpenNotebook`), while case documents and testimony are empty.
- On `restart_session`, gameplay generates a new `sessionId` and resets all case-local and shift-local state; presentation resets local overlay/stamp/typewriter state.

---

## 3. Dialogue, Inquiry & Evidence Invariants

- **Dialogue freshness:** `advance_dialogue` requires `{ sessionId, playbackInstanceId, expectedLineId }`. Gameplay validates session identity first (`'stale_session'`), then playback instance and expected line identity (`'stale_playback'`), preventing callbacks from a prior session or line from advancing a new session or dialogue. Typewriter reveal stays local in presentation.
- **Question bank:** `GENERIC_QUESTION_IDS` matches the 10-question GDD bank (§§12 & 27), including `generic.memory.android_encounter` (Victor's paid branch). `QuestionOptionView` is the single authoritative source for both generic and contextual prompts (`documentRecordId`, `revealDelayMs`, `isAnswered`, `effectiveCost`, `allowsZeroBalance`, `canAskNow`).
- **Replay & zero-balance:** Replaying an answered question has `effectiveCost: 0`, leaves `inquiriesRemaining` unchanged, and does not duplicate testimony. Hayes's `Project Continuity` prompt has `effectiveCost: 0` and `allowsZeroBalance: true`.
- **Evidence identity:** Every pinnable scalar field, repeatable table cell (`doc_cell` with persistent `rowId` + `columnId`), and testimony item carries an opaque engine-owned `EvidenceId` (`ev.*`, charset `[a-z0-9._-]`). UI dispatches `pin_evidence({ evidenceId })` alone; gameplay resolves content and eligibility. `UnorderedPairKey` (`${min}::${max}`) is collision-safe and order-independent.
- **Pin behavior:** Maximum `2` distinct active pins. Adding a 3rd distinct eligible item replaces the oldest pin; pinning an already-pinned item rejects with `'duplicate_pin'`. `PinTrayProjection.canEnquire` is the sole authoritative Enquire availability flag. During confrontation `dialogue_delivery`, pins remain visible and all pin mutations/resubmission are locked (`canPinAdd/Replace/Remove = false`, `PinTrayProjection.canEnquire = false`). On the final valid `advance_dialogue`, gameplay atomically publishes the new testimony, clears both pins, and returns to `investigation`.

---

## 4. Verdict, Hidden Ending & Post-Shift Report

- **Verdict & stamp impact sequencing:** `VerdictProjection.targetDocumentId` (`DocumentRecordId | null`) and `targetSlotId: 'hra_determination'` share one case-scoped target with `apply_verdict`.
  1. Gameplay accepts `apply_verdict`, commits `committedVerdict` irreversibly, and issues a pending `stamp_impact_complete` transition cue while keeping `showVerdictStampImpression: false` and subject reaction unavailable.
  2. Presentation animates the stamp and, at physical contact (or immediately for skipped animations / reduced motion), locally latches the ink impression and plays `sfx.stamp_impact`.
  3. Presentation dispatches `acknowledge_transition({ sessionId, transitionId, kind: 'stamp_impact_complete' })`.
  4. Gameplay atomically persists `showVerdictStampImpression: true` and begins `subject_reaction` -> `subject_departing` (`subject_departure_complete`) -> `awaiting_call` (or `ending_credits` after ordinary Hayes departure).
  5. Presentation transfers from the local ink impression to the persisted `showVerdictStampImpression` without flickering or replaying `sfx.stamp_impact`. Invalid applications leave verdict state unchanged.
- **Hidden ending:** Accepting Hayes's `Project Continuity` contextual inquiry immediately locks ordinary investigation (`phase: 'hidden_ending_dialogue'`, `endingRoute: 'project_continuity'`). After the final scripted line advances, gameplay enters `hidden_ending_finale` and emits `hidden_finale_complete` (Hayes `standing`, `sfx.chair_scrape`, silence, pause, blackout). Matching acknowledgment enters `ending_credits` (`credits_complete`). Hayes receives no verdict entry on the hidden route.
- **Post-shift report:** `VerdictProjection.postShiftReport` is `null` throughout play and through the hidden cut/credits. Only after `credits_complete` transitions to `shift_complete` does the engine populate `PostShiftReport` (excluding the protagonist's internal classification and unrelated authoring metadata).

---

## 5. Missing Assets, Reduced Motion & Audio Resilience

- If a visual asset is missing, animations are skipped, or reduced motion is enabled, presentation still dispatches `acknowledge_transition` for the active `PendingTransitionCue` so gameplay can advance.
- Audio playback failures, mute, or denied autoplay never block dialogue advancement or transition acknowledgments. One-shot audio cues are keyed by `AudioEventId` (`KeyedAudioEvent`) to prevent replay on re-render.
- **Master-art coordinate fit:** Fit the `1672x941` master art uniformly (`contain`) inside the `1920x1080` logical UI stage and apply the same scale and centered offset to all layer artwork and hitboxes.
