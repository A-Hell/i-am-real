# Ownership & Git workflow

| Area | Owner |
|---|---|
| src/engine, src/store, src/data, tests/logic | Antigravity (Gameplay Engineering) |
| src/components, src/scene, src/styles, src/App.tsx, public/assets, tests/visual | Antigravity (Temporary Visual Engineering; Codex unavailable) |
| docs/handoffs/codex | Codex (archived/historical; Codex unavailable) |
| docs/handoffs/antigravity | Antigravity |
| src/contracts, docs/integration, docs/canon, package.json, lockfile, configuration, src/main.tsx | Head Agent approval required |

## Git workflow — main only

- Keep a single remote branch: main.
- Antigravity temporarily covers both Gameplay Engineering and Visual Engineering in the Creative Director-approved single shared local checkout on `main`, while preserving the strict architectural boundary between gameplay and presentation. Git operations must be sequential, and every commit must be explicitly scoped to the task's authorized paths.
- Before starting: confirm the worktree is clean, run `git switch main` and `git pull --ff-only origin main`. If this fails, stop and report the divergence or local changes.
- Work only in your owned files. Make small, scoped local commits after running the relevant checks.
- Before pushing: coordinate an exclusive push window with Armaghan. Run `git fetch origin`; if there are newer commits, inspect their changes, then rebase only your unpublished local commits onto origin/main. Rerun affected checks.
- If there is a merge/rebase conflict, unexpected modification of owned/shared paths, or a check fails, stop and report the exact issue. Do not resolve a conflict by taking your entire version or the other agent's entire version. Never force push, reset away work, or rewrite published history.
- Once checks pass and Armaghan approves, push normally with `git push origin main`. If the push is rejected, fetch and repeat the integration check with permission; no force.
- The next agent must pull the new main before its next task. Main must remain buildable; unfinished code should be inactive or not pushed.
- Shared-file changes are serialized and explicitly approved by the Head Agent. An agent may not edit another agent's files merely because a feature needs them; request an interface/task adjustment instead.

Armaghan is the final push/integration authority. Head Agent supplies prompts and reviews reports. Agents do not assume they can inspect another account/session; Git commits and handoffs synchronize them.

## Integration checkpoints
H04: shared interfaces locked and tooling ready.
H16: gameplay engine and visual scene independently testable.
H28: content and visual assets connected.
H40: complete integration.
H48: feature freeze, full playable build.
H48–72: polish, bugs, regression and submission.
