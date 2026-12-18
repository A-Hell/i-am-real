# Interface lock — LOCKED — v1.1

**Status:** `LOCKED — v1.1`  
**Contract revision:** v1.1 (PH04-A05 minimal player-controlled pacing revision on top of v1.0)

PH01-A03 resolved all remaining PH01-C02 blockers. PH04-A05 adds a minimal lifecycle revision for player-initiated introductions and manual post-verdict document closure:
- `GamePhase`: added `'awaiting_introduction'` and `'awaiting_verdict_close'`.
- `GameCommand`: added `begin_introduction` and `close_verdict_document`.
- `AvailableInteractionsProjection`: added `canBeginIntroduction` and `canCloseVerdictDocument`.

From this point onward, any modification to `src/contracts/` or `docs/integration/CONTRACTS.md` requires explicit Head Agent approval.

## Contract entry points
- `src/contracts/index.ts` — Production presentation-facing entry point (excludes `authoring.ts` and `fixture.ts`).
- `src/contracts/authoring.ts` — Engine-only authoring, raw canonical document input types, and `GameplayStateSnapshot`.
- `src/contracts/fixture.ts` — Typed test/example fixtures (imported explicitly).
