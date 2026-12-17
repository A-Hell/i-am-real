# Antigravity — SETUP-00

Read AGENTS.md, README.md, OWNERSHIP.md, CONTRACT_STATUS.md and ASSET_MAP.md. Verify the fresh production repository and report, without starting implementation.

1. Confirm current working directory is the correct repository root and a separate clone, and inspect `git status --short`, `git branch --show-current`, `git log -1 --oneline`, and `git remote -v`. Do not print credentials or token-bearing URLs. Expect branch main, no pending edits and an origin corresponding to Armaghan’s repository.
2. Check Node and npm. If package-lock.json exists, run `npm ci`; otherwise report missing lockfile and ask Armaghan to create/commit it with npm install. Do not modify shared package versions.
3. Run `npm run typecheck` and `npm run build`. If build succeeds, start `npm run dev` and verify the initialization page renders in a browser, then stop the server. If browser verification is unavailable, explicitly report that rather than claiming success.
4. Verify the expected source directories, canon documents, 78 sprites, 8 transparent desk objects, document seals and bundled fonts exist. Confirm the combined room is reference-only and separable environment layers are pending by design.
5. Do not implement any gameplay, change contracts, generate assets, edit any other agent’s files, commit, or push. No branches.
6. Return a concise setup report using PASS/FAIL/NOT RUN, Node/npm versions, local commit hash, build/typecheck/smoke results, missing files, blockers, and READY / NOT READY for the contract-lock prompt.

Stop after reporting.
