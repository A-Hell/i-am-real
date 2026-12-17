# Interface lock — REVISED DRAFT (awaiting final review)

The PH01-A02 contract revisions addressing all P0, P1, and P2 findings from `docs/handoffs/codex/PH01-C01.md` and the Head Agent's binding decisions have been applied under `src/contracts/` and documented in `docs/integration/CONTRACTS.md`.

**Status:** `REVISED DRAFT — awaiting final review`

## Contract modules
- `src/contracts/ids.ts` — Canonical IDs, reconciled 10-question `GENERIC_QUESTION_IDS`, `EvidenceId`, `DocumentRowId`, `UnorderedPairKey`, `SessionId`, `PlaybackInstanceId`, `TransitionId`, `AudioEventId`.
- `src/contracts/assets.ts` — Stage coordinates (`1920x1080` / `1672x941`), subject-scoped `CharacterSpriteStateFor<S>`, local blink overlay policy, `KeyedAudioEvent`, `DocumentPortraitSlot`, `PresentationAckKind`.
- `src/contracts/documents.ts` — Normalized schema (`NormalizedDocumentTemplateSchema`) for all 17 templates, `FieldPresenceStatus`, `issuer`, `priorVerdict`, persistent `rowId`, and cell-level `evidenceId`.
- `src/contracts/case.ts` — Player-facing dialogue, `EvidenceLocation`, `PinnedEvidenceView`, `TestimonyEntry`, `JournalEntry`, single `QuestionOptionView`, and nullable `PostShiftReport`.
- `src/contracts/authoring.ts` — Engine-only authoring contracts (excluded from `src/contracts/index.ts`).
- `src/contracts/lifecycle.ts` — `GamePhase` (including `hidden_ending_dialogue`, `hidden_ending_finale`, `ending_credits`, `shift_complete`), `GameplayStateSnapshot`, and `PresentationLocalState`.
- `src/contracts/commands.ts` — Typed `GameCommand` union with freshness tokens and `CommandResult`.
- `src/contracts/selectors.ts` — `GameViewProjection`, `AvailableInteractionsProjection`, and `GameStoreAdapter`.
- `src/contracts/fixture.ts` — Expanded typed consumer fixtures.
- `src/contracts/index.ts` — Single presentation-facing export entry point.

Do not begin PH02 implementation until Head Agent approves and locks this revision.
