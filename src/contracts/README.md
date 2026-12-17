# Shared contracts

**Status:** `FINAL DRAFT — awaiting lock`

- **Presentation & shared public entry point:** [src/contracts/index.ts](file:///d:/Codes/Hackathon/i-am-real/src/contracts/index.ts) (excludes `authoring.ts` and `fixture.ts`)
- **Engine-only authoring & snapshot types:** [src/contracts/authoring.ts](file:///d:/Codes/Hackathon/i-am-real/src/contracts/authoring.ts)
- **Typed fixtures:** [src/contracts/fixture.ts](file:///d:/Codes/Hackathon/i-am-real/src/contracts/fixture.ts) (import explicitly in tests/examples)
- **Architecture & integration spec:** [docs/integration/CONTRACTS.md](file:///d:/Codes/Hackathon/i-am-real/docs/integration/CONTRACTS.md)

Contract additions or changes require Head Agent approval; both agents must sync to the same revision.
