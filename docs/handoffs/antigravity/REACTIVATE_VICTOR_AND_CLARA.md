# Reactivating Victor Hale and Clara Bennett — Handoff Guide

Victor Hale (Subject 05) and Clara Bennett (Subject 08) were temporarily excluded from the active playable roster (reducing the active shift from 11 to 9 subjects), while **all** of their canonical case data, dialogue, documents, sprites, expressions, and tests remain intact in the repository.

---

## What Is Still Intact (No Restoration Needed)

- **Case authoring & dialogue:** [src/data/victor.ts](file:///d:/Codes/Hackathon/i-am-real/src/data/victor.ts), [src/data/clara.ts](file:///d:/Codes/Hackathon/i-am-real/src/data/clara.ts), and `ALL_CANONICAL_CASES` in [src/data/cases.ts](file:///d:/Codes/Hackathon/i-am-real/src/data/cases.ts).
- **Documents & contracts:** `docs/canon/case-documents.json`, `src/data/documents.ts`, and `SUBJECT_IDS` in `src/contracts/ids.ts`.
- **Artwork & registration:** `public/assets/characters/victor/`, `public/assets/characters/clara/`, `public/assets/portraits/`, `docs/art-reference/characters-manifest.json`, `src/scene/spriteRegistration.ts`, `src/scene/seatedContact.ts`.
- **Audio voice profiles:** `VOICE_STYLES.victor` and `VOICE_STYLES.clara` in `src/scene/audio.ts`.
- **Canonical authoring tests:** All 11-subject catalogue & confrontation tests in `tests/logic/catalogue-coverage.test.ts` continue to run against `ALL_CANONICAL_CASES`.

---

## Steps to Reactivate Both Subjects (Back to 11-Subject Campaign)

### 1. Re-enable them in [src/data/cases.ts](file:///d:/Codes/Hackathon/i-am-real/src/data/cases.ts)
Replace the `INACTIVE_SUBJECT_IDS` filter:
```ts
// Before (9 active subjects):
const INACTIVE_SUBJECT_IDS = new Set(['victor', 'clara']);

export const CAMPAIGN_CASES: readonly CaseAuthoringRecord[] = ALL_CANONICAL_CASES.filter(
  (record) => !INACTIVE_SUBJECT_IDS.has(record.subjectId),
);

export const ACTIVE_SUBJECT_IDS = CAMPAIGN_CASES.map((record) => record.subjectId);
```

With:
```ts
// After (all 11 canonical subjects active):
export const CAMPAIGN_CASES: readonly CaseAuthoringRecord[] = ALL_CANONICAL_CASES;

export const ACTIVE_SUBJECT_IDS = CAMPAIGN_CASES.map((record) => record.subjectId);
```

*(To reactivate only one of them, simply remove `'victor'` or `'clara'` from `INACTIVE_SUBJECT_IDS`.)*

Because the following systems already derive their roster dynamically from `CAMPAIGN_CASES` / `ACTIVE_SUBJECT_IDS`, they update **automatically** with zero edits:
- Store & engine (`src/store/gameStore.ts` → `DEFAULT_CATALOG.cases`)
- Startup asset preloading & upcoming subject warming (`src/scene/startupAssets.ts`)
- Remaining subjects banner (`src/components/ScreeningRoom.tsx` via `view.totalCases`)
- F2 Developer Panel dropdown (`src/components/DevPanel.tsx`)
- Shift persistence & Continue Shift (`src/engine/persistence.ts`, `src/scene/shiftSave.ts`)

### 2. Update the two hardcoded active-count assertions in logic tests
- **[tests/logic/catalogue-coverage.test.ts](file:///d:/Codes/Hackathon/i-am-real/tests/logic/catalogue-coverage.test.ts#L301):**
  Change `assert.equal(CAMPAIGN_CASES.length, 9);` → `assert.equal(CAMPAIGN_CASES.length, 11);` (and update the test title from `9-case` to `11-case`).
- **[tests/logic/confrontation-verdict.test.ts](file:///d:/Codes/Hackathon/i-am-real/tests/logic/confrontation-verdict.test.ts#L547):**
  Change `assert.equal(afterElias.totalCases, 9);` → `assert.equal(afterElias.totalCases, 11);`.

### 3. Optional: LocalStorage Save Compatibility Note
- Existing players with an in-progress 9-subject save in `localStorage` (`iar_saved_shift_v1`) have `caseIndex` stored as an integer index into `CAMPAIGN_CASES`.
- If you want to prevent old 9-subject saves from landing on a shifted subject after re-enabling Victor & Clara, bump `SAVE_STORAGE_KEY` in [src/scene/shiftSave.ts](file:///d:/Codes/Hackathon/i-am-real/src/scene/shiftSave.ts#L10) (e.g., `'iar_saved_shift_v1'` → `'iar_saved_shift_v2'`).

---

## Verification After Reactivating

Run:
```powershell
npm.cmd run typecheck
npm.cmd run build
node tests/logic/run.mjs
```

Confirm:
- `15/15` logic tests pass (including full 11-case normal and hidden ending routes).
- F2 Dev Panel lists all 11 subjects (`01` through `11`), including `05 — Victor Hale` and `08 — Clara Bennett`.
- Remaining subjects banner counts down from `10 subjects remaining` (`1 / 11 completed`).
