# Interface lock — DRAFT (awaiting review)

The shared TypeScript contract draft has been authored under `src/contracts/` and documented in `docs/integration/CONTRACTS.md`.

**Status:** `DRAFT — awaiting Head Agent and Codex review`

## Implemented contract modules
- `src/contracts/ids.ts` — Stable case, subject, question, document, testimony, pair, and transition identifiers.
- `src/contracts/assets.ts` — Stage coordinates (`1920x1080` / `1672x941`), character states, door states, desk objects, seals, audio cues, and transition acknowledgments.
- `src/contracts/documents.ts` — All 17 `template-schema.json` document template types, repeatable `rows`, contextual prompts, and `DocumentView`.
- `src/contracts/case.ts` — Internal `CaseAuthoringRecord` (separated from player-facing projections), dialogue sequences, inquiry cost semantics, `EvidenceRef`, confrontation rules, and journal entries.
- `src/contracts/lifecycle.ts` — `GamePhase` lifecycle and strict `GameplayStateSnapshot` vs `PresentationLocalState` ownership boundary.
- `src/contracts/commands.ts` — Typed `GameCommand` union, `CommandRejectionReason`, and `CommandResult`.
- `src/contracts/selectors.ts` — Read-only `GameViewProjection` and `CommandDispatcher`.
- `src/contracts/fixture.ts` — Typed consumer usage fixture.
- `src/contracts/index.ts` — Single public export entry point.

Until Head Agent and Codex approve and lock these contracts, do not begin PH02 engine or UI implementation against them.
