# Interface lock — pending

The repository bootstrap intentionally contains no gameplay interface implementation. The next Head Agent task will specify and lock the TypeScript contracts for:

- Stable subject, document, field, question, statement, confrontation and expression IDs.
- Case data shape, dialogue sequences, evidence selectors, authored condition handling and verdict rules.
- Orthogonal game-state and active-panel/view state; gameplay owns transitions.
- Public commands and read-only UI selectors. Codex consumes these; Antigravity implements them.
- Character pose/state and scene transition events, animation-completion acknowledgments and interruption behavior.
- Asset paths, fallback behavior, document pinning and inspection view.
- Unit and integration test acceptance criteria.

Until these definitions are reviewed, do not write separate incompatible versions of the shared store, schemas or presentation adapters. No speculative interface claims should be treated as accepted.
