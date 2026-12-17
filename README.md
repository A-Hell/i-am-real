# I am real.
**Your claim is under review.**

Production repository bootstrap for the 72-hour build: 48 hours implementation, 24 hours polish/testing/submission.

## First-time setup (Windows, VS Code)
1. Extract the ZIP and open the inner i-am-real folder in VS Code. You may also open i-am-real.code-workspace.
2. In the integrated terminal, run:
   ```powershell
   node -v
   npm -v
   npm install
   npm run dev
   ```
3. Open the local URL printed by Vite. Only a temporary initialization screen is expected; no game code has been implemented yet.
4. Stop the dev server with Ctrl+C, then run:
   ```powershell
   npm run typecheck
   npm run build
   ```
5. Initialize Git with `git init -b main`, then `git add .` and `git commit -m "Initialize production repository"`. Commit the npm-generated package-lock.json. Use VS Code's Publish Branch / Publish to GitHub action (prefer a private repository until submission), or create an empty repository on GitHub and add its remote manually.
6. After main is published, create separate local clones of the same main branch for Codex and Antigravity (see docs/integration/OWNERSHIP.md). Do not create additional branches or share the same working directory between agents. Coordinate push times with Armaghan.

The repository includes confirmed existing artwork, canonical source documentation and a minimal Vite bootstrap only. No disposable prototype code, old rendered scene packages, full trailer media, previous document renderer, or generated build exists here. Keep the master ZIP locally for reference. The combined room/chair/desk is in docs/art-reference/ for composition only; corrected separable assets are pending.

## Entry points
- AGENTS.md — read before any task.
- docs/integration/OWNERSHIP.md — responsibilities, main-only synchronization.
- docs/integration/CONTRACT_STATUS.md — interfaces still pending Head Agent lock.
- docs/integration/ASSET_MAP.md — artwork paths and mandatory environment correction.
- docs/canon/ — current design and authored evidence.
- docs/handoffs/TEMPLATE.md — required completion report.

The initial package versions are explicitly selected for a small React + TypeScript + Vite + Zustand setup. Dependencies and the lockfile must be installed on your machine; no node_modules or package-lock.json is bundled. Verify installation/build before assigning implementation. Keep all changes within event rules, and don't reuse earlier prototype code.
