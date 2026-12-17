# Shared Contracts — *I am real.*

**Status:** `DRAFT — awaiting Head Agent and Codex review`  
**Public entry point:** [src/contracts/index.ts](file:///d:/Codes/Hackathon/i-am-real/src/contracts/index.ts)

This document defines the shared TypeScript interface between **Antigravity (Gameplay Engineering)** and **Codex (Visual Engineering)**. All contract modules are pure TypeScript with zero React or Zustand dependencies.

---

## 1. Module Structure

| Module | Purpose |
|---|---|
| `src/contracts/ids.ts` | Canonical IDs (`SubjectId`, `CaseId`, `QuestionId`, `DocumentRecordId`, `TestimonyId`, `UnorderedPairKey`, `TransitionId`) and constants (`MAX_SUPPLEMENTARY_INQUIRIES = 5`, `MAX_ACTIVE_PINS = 2`). |
| `src/contracts/assets.ts` | Stage coordinates (`1920x1080` UI / `1672x941` master art), per-subject `CharacterSpriteState`, `DoorVisualState`, `DeskObjectId`, `DocumentSealId`, `AudioCueId`, `ChatterAudioProfile`, and `PendingTransitionCue`. |
| `src/contracts/documents.ts` | All 17 `DocumentTemplateId` values from `template-schema.json`, repeatable `rows`, `CanonicalDocumentRecord`, `DocumentContextualPrompt`, and `DocumentView`. |
| `src/contracts/case.ts` | Internal `CaseAuthoringRecord` (with `groundTruth` and `ConfrontationOutcomeKind`), `DialogueSequence`, `EvidenceRef`, `AuthoredConfrontationRule`, `TestimonyEntry`, `JournalEntry`, and `QuestionOptionView`. |
| `src/contracts/lifecycle.ts` | `GamePhase`, `GameplayStateSnapshot`, and `PresentationLocalState` ownership boundary. |
| `src/contracts/commands.ts` | `GameCommand` discriminated union, `CommandRejectionReason`, and `CommandResult`. |
| `src/contracts/selectors.ts` | Read-only `GameViewProjection` and `CommandDispatcher`. |
| `src/contracts/fixture.ts` | Typed consumer example (`SAMPLE_INVESTIGATION_VIEW`, `samplePresentationDispatch`). |

---

## 2. State Ownership Boundary

### Gameplay State (Antigravity)
- `phase` (`GamePhase`), `caseIndex`, `currentSubjectId`
- `inquiriesRemaining` (starts at `5` per subject)
- `answeredQuestionIds` (replaying an answered question is free)
- `testimony` (per-subject completed statements, including confrontation replies)
- `journal` (persistent personal journal across subjects)
- `activePinIds` (0–2 distinct `EvidenceRef` items)
- `confrontedPairKeys` (unordered pairs already confronted for the current subject)
- `committedVerdict` and `verdictHistory`
- `pendingTransition` (`TransitionId` + `PresentationAckKind`)
- `endingTriggered`

### Presentation State (Codex)
- `focusedDocumentId` and document cycling index
- `activeOverlay` (`handbook-open` / `notebook-open`) and `notebookTab`
- `heldStamp` (stamp pickup and right-click/Escape cancellation before HRA application)
- `hoveredTargetId`
- `typewriterRevealedChars` / `typewriterComplete`
- Local animation playback and audio mute/volume

**Invariant:** Presentation state must never bypass `CommandDispatcher` validation or directly mutate gameplay state. Opening the handbook, notebook, or document pile does not alter `GamePhase`.

---

## 3. Lifecycle & Transition Acknowledgments

```text
session_init -> awaiting_call -> subject_arriving (ack) -> introduction (dialogue)
  -> investigation <-> dialogue_delivery
  -> verdict_committed -> subject_reaction -> subject_departing (ack)
  -> awaiting_call | shift_complete
```

- **Hidden ending branch:** During `hayes` investigation, asking Hayes's special contextual directive question transitions directly to `hidden_ending` (`endingRoute: 'project_continuity'`). Reading or pinning classified documents alone never triggers the ending.
- **Stale / duplicate acknowledgments:** Every transition requiring presentation completion emits a `PendingTransitionCue` with a unique `transitionId`. `acknowledge_transition` commands with a mismatched `transitionId`, mismatched `kind`, or when no transition is pending are rejected with `'stale_transition'` or `'invalid_phase'`.

---

## 4. Inquiry, Evidence & Confrontation Invariants

- **Inquiry budget:** `5` supplementary inquiries per subject shared across generic (`10` standard questions) and contextual document prompts. Mandatory introduction is free (`0`). Replaying an already-answered question is free (`0`).
- **Special exchanges:** Daniel (`have_we_met_before`), Victor, and Simon (`what_happened_to_your_friend`) special narrative exchanges cost `1` inquiry. Hayes's `Project Continuity` contextual question is free (`effectiveCost: 0`, `allowsZeroBalance: true`).
- **Pinning:** Maximum `2` distinct pins (`doc_field` or `testimony`), identified by stable `evidenceId` independent of display text. Pins persist across inspection views and clear after a confrontation completes.
- **Confrontation:** Supports `doc_field`–`doc_field`, `doc_field`–`testimony`, and `testimony`–`testimony`. Pair identity is order-independent (`UnorderedPairKey`: `${minId}::${maxId}`). Each distinct pair may be confronted at most once per subject (`'pair_already_confronted'`). Confrontations cost `0` inquiries. Unauthored pairs play the subject's deterministic fallback sequence. No contradiction hints or outcome labels are exposed in `GameViewProjection`.

---

## 5. Documents & Stage Coordinates

- **Order:** `hra` is always `orderIndex: 0` and `isVerdictTarget: true`. All subject documents are available upfront.
- **Templates:** All 17 template IDs from `docs/canon/template-schema.json` are preserved verbatim. Repeatable `rows` are supported for `municipal`, `family`, `handlers`, and `observations`.
- **Coordinates:** Logical UI stage is `1920 x 1080`; master art composition is `1672 x 941` (`deskBackEdgeY = 548`, `subjectCenterX = 836`).

---

## 6. Integration Example

See [src/contracts/fixture.ts](file:///d:/Codes/Hackathon/i-am-real/src/contracts/fixture.ts) for a typed example showing how Codex reads `GameViewProjection` and dispatches `GameCommand` via `CommandDispatcher`.

---

## 7. Open Ambiguities & Proposed Resolutions (For Head Agent)

1. **Repeatable table cell pinning:** In `municipal`, `family`, `handlers`, and `observations` documents, `rows` are arrays of objects. `EvidenceRef` (`kind: 'doc_field'`) currently includes optional `rowIndex` and `columnId` alongside `fieldId`. Confirm whether table cells should be pinnable individually or if only top-level `fields` are pinnable.
2. **End-of-shift accuracy report:** GDD Section 20.3 marks end-of-shift feedback as proposed. `VerdictProjection.verdictHistory` exposes the player's committed verdicts; an optional post-shift summary projection (mapping verdicts against `groundTruth` only after `shift_complete`) can be added once Head Agent locks Section 20.3.
3. **Confrontation `advance_dialogue` pin clearing:** Confirm whether `pins` clear immediately upon `submit_confrontation` or upon completion of the final line of the confrontation's `dialogue_delivery` sequence (contract currently assumes clearing upon sequence completion per GDD §9.2).
