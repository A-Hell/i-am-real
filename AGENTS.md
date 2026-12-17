# I am real. — Production repository directives

The Creative Director is Armaghan. The Head Agent owns canon, interface contracts, task prompts and acceptance decisions. Work on main in the approved shared local checkout and only in the directories assigned by your task prompt.

## Authority order
1. The current task prompt and explicitly approved change decisions.
2. Approved shared interface contracts in docs/integration/ and src/contracts/.
3. docs/canon/I_am_real_Living_Game_Design_Document_v1.8.docx (the text companion is convenient, but the original is authoritative).
4. Existing authored evidence data, template schema and production art manifests.
5. Handbook and worldbuilding guide as supporting material. Resolve conflicts with the GDD; do not invent facts.

## Responsibilities
**Codex — Visual Engineering:** own public/assets/, src/components/, src/scene/, src/styles/, src/App.tsx, tests/visual/ and docs/handoffs/codex/. Generate missing assets, render the environment as independent layers, implement graphical inspection UI, animations and visual polish. Read the gameplay contract; never implement duplicate game rules or mutate game state outside the public API.

**Antigravity — Gameplay Engineering:** own src/engine/, src/store/, src/data/, tests/logic/ and docs/handoffs/antigravity/. Implement deterministic gameplay and authored cases, question/decrement rules, evidence pairing, verdicts, progression and ending triggers. Export stable selectors, commands, types and view data as agreed. Never generate scene art or modify Codex-owned UI.

**Shared / controlled:** src/contracts/, docs/integration/, tooling and dependency files, src/main.tsx and docs/canon/. An agent may read anything, but proposed shared changes require an explicit Head Agent decision, a coordinated update and a contract revision log. Do not modify the other agent's files.

## Working rules
- Do not start implementing the shared store or UI against guessed interface definitions. Wait for the contract lock and first task prompt.
- Main is the only branch. Codex and Antigravity operate in the Creative Director-approved single shared local checkout on `main` (never concurrently on the same files). Start a task from a clean, synchronized main; run git operations sequentially, make explicitly scoped local commits touching only your assigned files, and coordinate pushes one at a time with Armaghan. Before pushing, fetch/rebase unpublished local commits onto current origin/main, rerun affected checks, and request approval to push. If another agent changed an owned/shared file unexpectedly, or a conflict appears, stop and report it; never overwrite changes.
- Do not alter story facts, approved faces, labels, names or case data to make implementation easier. Report missing details instead.
- All text is rendered as real HTML, not AI-generated gameplay lettering. Use provided fonts, seals and ink. Never mark a visual artifact as an evidence clue.
- Keep developer-only case metadata, potential spoilers and source documents out of public/assets/ and any intentional player-facing UI. Client-only builds cannot provide real secrecy from developer tools; don't pretend otherwise.
- Treat older prototype materials and any pre-event renderer as references only; the new implementation is authored during the build phase. The production repo does not include the disposable prototype source.
- Read-only remote synchronization is allowed when relevant to the assigned task. Push or deploy only with Armaghan’s explicit approval. Never force-push or rewrite published history.
- Run relevant checks after every task; mark unrun checks as unrun. Record real blockers.
- Deliver a short handoff report in your role's handoff directory, with commit hash, changed paths, contracts affected, test results, screenshots (if relevant), known issues and next action.
