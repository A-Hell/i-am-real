# Interface lock — LOCKED — v1.0

**Status:** `LOCKED — v1.0`  
**Contract revision:** v1.0 (PH01-A03 accepted by Head Agent)

PH01-A03 resolves all remaining PH01-C02 blockers (stamp impact ownership, cross-session dialogue safety, single Enquire authority, clean export boundaries, and fixture consistency). Runtime verification remains scheduled for implementation phases (PH02+).

From this point onward, any modification to `src/contracts/` or `docs/integration/CONTRACTS.md` requires explicit Head Agent approval.

## Contract entry points
- `src/contracts/index.ts` — Production presentation-facing entry point (excludes `authoring.ts` and `fixture.ts`).
- `src/contracts/authoring.ts` — Engine-only authoring, raw canonical document input types, and `GameplayStateSnapshot`.
- `src/contracts/fixture.ts` — Typed test/example fixtures (imported explicitly).
