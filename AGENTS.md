# I am real. — Production repository directives

The Creative Director is Armaghan. The Head Agent owns canon, interface contracts, task prompts and acceptance decisions. Work on main in the approved shared local checkout and only in the directories assigned by your task prompt.

## Authority order
1. The current task prompt and explicitly approved change decisions.
2. Approved shared interface contracts in docs/integration/ and src/contracts/.
3. docs/canon/I_am_real_Living_Game_Design_Document_v1.8.docx (the text companion is convenient, but the original is authoritative).
4. docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md (authoritative supplementary narrative specification for character dialogue, introductions, inquiries, confrontations, fallbacks, special exchanges and verdict reactions; supersedes abbreviated GDD §27.2 dialogue reconstructions while preserving GDD v1.8 mechanics, identities, records and locked contracts).
5. Existing authored evidence data, template schema and production art manifests.
6. Handbook and worldbuilding guide as supporting material. Resolve conflicts with the GDD and Dialogue Catalogue; do not invent facts.

## Responsibilities
**Temporary Dual Ownership (until further notice):** Codex is temporarily unavailable, so Antigravity assumes responsibility for both **Gameplay Engineering** (`src/engine/`, `src/store/`, `src/data/`, `tests/logic/`, `docs/handoffs/antigravity/`) and **Visual Engineering** (`public/assets/`, `src/components/`, `src/scene/`, `src/styles/`, `src/App.tsx`, `tests/visual/`).

The architectural separation between gameplay and presentation remains strictly enforced:
- **Gameplay layer (`src/engine/`, `src/store/`, `src/data/`):** owns deterministic gameplay, authored cases, question/decrement rules, evidence pairing, verdicts, progression and ending triggers, exposing stable selectors and commands. Never embeds UI logic.
- **Visual layer (`public/assets/`, `src/components/`, `src/scene/`, `src/styles/`, `src/App.tsx`):** consumes the locked gameplay contract, renders independent layers/UI, and never implements duplicate game rules or mutates gameplay state outside `GameStoreAdapter`.

**Shared / controlled:** src/contracts/, docs/integration/, tooling and dependency files, src/main.tsx and docs/canon/. An agent may read anything, but proposed shared changes require an explicit Head Agent decision, a coordinated update and a contract revision log. Do not modify the other agent's files.

## Working rules
- Do not start implementing the shared store or UI against guessed interface definitions. Wait for the contract lock and first task prompt.
- Main is the only branch. Antigravity operates in the Creative Director-approved single shared local checkout on `main` (preserving strict separation between gameplay and visual layers). Start a task from a clean, synchronized main; run git operations sequentially, make explicitly scoped local commits touching only your assigned files, and coordinate pushes one at a time with Armaghan. Before pushing, fetch/rebase unpublished local commits onto current origin/main, rerun affected checks, and request approval to push. If an unexpected modification or conflict appears, stop and report it; never overwrite changes.
- Do not alter story facts, approved faces, labels, names or case data to make implementation easier. Report missing details instead.
- All text is rendered as real HTML, not AI-generated gameplay lettering. Use provided fonts, seals and ink. Never mark a visual artifact as an evidence clue.
- Keep developer-only case metadata, potential spoilers and source documents out of public/assets/ and any intentional player-facing UI. Client-only builds cannot provide real secrecy from developer tools; don't pretend otherwise.
- Treat older prototype materials and any pre-event renderer as references only; the new implementation is authored during the build phase. The production repo does not include the disposable prototype source.
- Read-only remote synchronization is allowed when relevant to the assigned task. Push or deploy only with Armaghan’s explicit approval. Never force-push or rewrite published history.
- Run relevant checks after every task; mark unrun checks as unrun. Record real blockers.
- Deliver a short handoff report in your role's handoff directory, with commit hash, changed paths, contracts affected, test results, screenshots (if relevant), known issues and next action.
