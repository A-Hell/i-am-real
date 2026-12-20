import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeFeedbackOverview,
  DEFAULT_FEEDBACK_FILTERS,
  escapeCsvCell,
  filterFeedbackEntries,
  filterWrittenFeedbackEntries,
  normalizeStoredFeedbackRow,
  paginateItems,
  serializeFeedbackEntriesToCsv,
} from '../../src/admin/analytics';
import { createEmptyAnswersV2, type FeedbackDatabaseStoredRow } from '../../src/feedback/schema';

function makeV2Row(
  id: string,
  overrides: Partial<FeedbackDatabaseStoredRow> & {
    ratings?: Partial<ReturnType<typeof createEmptyAnswersV2>['ratings']>;
    choices?: Partial<ReturnType<typeof createEmptyAnswersV2>['choices']>;
    written?: Partial<ReturnType<typeof createEmptyAnswersV2>['written']>;
  } = {},
): FeedbackDatabaseStoredRow {
  const base = createEmptyAnswersV2();
  const answers = {
    ratings: { ...base.ratings, ...(overrides.ratings ?? {}) },
    choices: { ...base.choices, ...(overrides.choices ?? {}) },
    written: { ...base.written, ...(overrides.written ?? {}) },
  };
  return {
    id,
    created_at: overrides.created_at ?? '2026-12-20T12:00:00.000Z',
    schema_version: overrides.schema_version ?? 2,
    game_version: overrides.game_version ?? '0.1.0',
    answers: (overrides.answers ?? answers) as unknown as Record<string, unknown>,
    ending_route: overrides.ending_route !== undefined ? overrides.ending_route : 'normal_shift_complete',
    verdicts_completed: overrides.verdicts_completed ?? 9,
    accuracy_percent: overrides.accuracy_percent !== undefined ? overrides.accuracy_percent : '88.89',
    shift_duration_seconds:
      overrides.shift_duration_seconds !== undefined ? overrides.shift_duration_seconds : 1200,
  };
}

test('analytics excludes unanswered nulls and did_not_finish from numeric averages while preserving 0% accuracy', () => {
  const row1 = normalizeStoredFeedbackRow(
    makeV2Row('00000000-0000-4000-8000-000000000001', {
      ratings: { overall_experience: 5, visuals_art_direction: 4 },
      choices: { ending_satisfaction: '5', pacing: 'just_right' },
      written: { bugs_or_technical: 'Minor flicker on resize.' },
      ending_route: 'normal_shift_complete',
      verdicts_completed: 9,
      accuracy_percent: '100.00',
      shift_duration_seconds: 1000,
    }),
  );

  // Unanswered overall_experience (null), did_not_finish ending, and genuine 0% accuracy on 8 verdicts
  const row2 = normalizeStoredFeedbackRow(
    makeV2Row('00000000-0000-4000-8000-000000000002', {
      ratings: { overall_experience: null, visuals_art_direction: 2 },
      choices: { ending_satisfaction: 'did_not_finish', pacing: 'too_slow' },
      written: { change_or_improve: 'Faster door animation.' },
      ending_route: 'project_continuity',
      verdicts_completed: 8,
      accuracy_percent: 0,
      shift_duration_seconds: 1400,
    }),
  );

  // Unavailable accuracy (0 verdicts completed) and null duration
  const row3 = normalizeStoredFeedbackRow(
    makeV2Row('00000000-0000-4000-8000-000000000003', {
      ratings: { overall_experience: 3 },
      choices: { ending_satisfaction: '3' },
      ending_route: null,
      verdicts_completed: 0,
      accuracy_percent: null,
      shift_duration_seconds: null,
    }),
  );

  const overview = computeFeedbackOverview([row1, row2, row3]);

  assert.equal(overview.totalResponses, 3);
  // Overall experience: (5 + 3) / 2 = 4.00 (row2 null excluded, not counted as 0)
  assert.equal(overview.overallExperience.mean, 4);
  assert.equal(overview.overallExperience.sampleSize, 2);

  // Sound & music was unanswered on all 3 -> mean is null, sampleSize is 0 (never 0)
  const soundBar = overview.ratingBars.find((b) => b.key === 'sound_music')!;
  assert.equal(soundBar.mean, null);
  assert.equal(soundBar.sampleSize, 0);

  // Accuracy: (100 + 0) / 2 = 50% (row2 genuine 0% included; row3 null excluded)
  assert.equal(overview.reportedAccuracy.mean, 50);
  assert.equal(overview.reportedAccuracy.sampleSize, 2);

  // Duration: (1000 + 1400) / 2 = 1200s
  assert.equal(overview.reportedShiftDuration.mean, 1200);
  assert.equal(overview.reportedShiftDuration.sampleSize, 2);

  // Ending satisfaction: (5 + 3) / 2 = 4.00; did_not_finish = 1; unanswered = 0
  assert.equal(overview.endingSatisfaction.mean, 4);
  assert.equal(overview.endingSatisfaction.numericSampleSize, 2);
  assert.equal(overview.endingSatisfaction.didNotFinishCount, 1);
  assert.equal(overview.endingSatisfaction.unansweredCount, 0);

  // Technical issues count = 1 (only row1 has bugs_or_technical)
  assert.equal(overview.technicalIssueCount, 1);

  // Ending distribution covers normal, hidden, and unknown
  assert.deepEqual(
    overview.endingDistribution.map((d) => [d.category, d.count]),
    [
      ['normal_shift_complete', 1],
      ['project_continuity', 1],
      ['unknown', 1],
    ],
  );
});

test('legacy v1 normalization maps only true equivalents and preserves incompatible fields separately', () => {
  const legacyRow: FeedbackDatabaseStoredRow = {
    id: '00000000-0000-4000-8000-000000000099',
    created_at: '2026-12-19T18:00:00.000Z',
    schema_version: 1,
    game_version: '0.0.9',
    answers: {
      ratings: {
        overall: 5,
        engagement: 4,
        characters: 5,
        visuals: 4, // combined visuals/setting/atmosphere in v1 — must NOT pollute separate v2 art vs atmosphere
        story: 5,
      },
      loreExplored: 'Yes, thoroughly',
      pacingFeel: 'A bit slow / dragged',
      draggedOrWeird: 'Document 4 felt slightly long.',
      improvements: 'Add a subtle remaining counter.',
    },
    ending_route: 'normal_shift_complete',
    verdicts_completed: 9,
    accuracy_percent: 77.78,
    shift_duration_seconds: 1500,
  };

  const normalized = normalizeStoredFeedbackRow(legacyRow);
  assert.equal(normalized.answers.ratings.overall_experience, 5);
  assert.equal(normalized.answers.ratings.characters_personalities, 5);
  // Incompatible combined v1 ratings stay null in v2 bars so v2 art vs immersion split stays clean
  assert.equal(normalized.answers.ratings.visuals_art_direction, null);
  assert.equal(normalized.answers.ratings.atmosphere_immersion, null);
  assert.equal(normalized.answers.choices.pacing, 'too_slow');
  assert.equal(normalized.answers.written.change_or_improve, 'Add a subtle remaining counter.');

  // Incompatible legacy fields are preserved with explicit Legacy v1 labels
  const legacyKeys = normalized.legacyFields.map((f) => f.key);
  assert.ok(legacyKeys.includes('visuals'));
  assert.ok(legacyKeys.includes('engagement'));
  assert.ok(legacyKeys.includes('loreExplored'));
  assert.ok(legacyKeys.includes('draggedOrWeird'));
});

test('filtering, written-issue views, and multi-page aggregation operate across full matching dataset', () => {
  const entries = Array.from({ length: 25 }, (_, idx) =>
    normalizeStoredFeedbackRow(
      makeV2Row(`00000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`, {
        created_at: idx < 5 ? '2026-12-18T10:00:00.000Z' : '2026-12-20T15:00:00.000Z',
        game_version: idx % 2 === 0 ? '0.1.0' : '0.1.0-preview',
        ending_route: idx % 3 === 0 ? 'project_continuity' : 'normal_shift_complete',
        ratings: { overall_experience: idx % 5 === 0 ? null : 4 },
        written: {
          bugs_or_technical: idx === 2 ? 'Audio stuttered on tab switch' : null,
          change_or_improve: idx === 4 ? 'Larger handbook arrows' : null,
        },
      }),
    ),
  );

  // Filter to production version '0.1.0' on 2026-12-20
  const filtered = filterFeedbackEntries(entries, {
    ...DEFAULT_FEEDBACK_FILTERS,
    gameVersion: '0.1.0',
    dateFrom: '2026-12-20',
    dateTo: '2026-12-20',
  });
  assert.equal(filtered.length, 10);

  // Paginate with pageSize 4 -> page 1 has 4 items, yet overview aggregates all 10 matching rows!
  const page1 = paginateItems(filtered, 1, 4);
  assert.equal(page1.items.length, 4);
  assert.equal(page1.totalPages, 3);
  const overview = computeFeedbackOverview(filtered);
  assert.equal(overview.totalResponses, 10);

  // Default filters exclude -preview / -dev submissions from production metrics
  const defaultProdOnly = filterFeedbackEntries(entries, DEFAULT_FEEDBACK_FILTERS);
  assert.equal(defaultProdOnly.length, 13);

  // Filter unanswered overall rating (including dev/preview)
  const unansweredOnly = filterFeedbackEntries(entries, {
    ...DEFAULT_FEEDBACK_FILTERS,
    includeDevAndPreview: true,
    overallRating: 'unanswered',
  });
  assert.equal(unansweredOnly.length, 5);

  // Search written feedback (including dev/preview)
  const bugSearch = filterFeedbackEntries(entries, {
    ...DEFAULT_FEEDBACK_FILTERS,
    includeDevAndPreview: true,
    searchQuery: 'tab switch',
  });
  assert.equal(bugSearch.length, 1);

  assert.equal(filterWrittenFeedbackEntries(entries, 'bugs_only').length, 1);
  assert.equal(filterWrittenFeedbackEntries(entries, 'improvements_only').length, 1);
  assert.equal(filterWrittenFeedbackEntries(entries, 'issues_and_improvements').length, 2);
});

test('CSV export escapes commas, quotes, newlines, nulls, and spreadsheet formula-injection payloads', () => {
  assert.equal(escapeCsvCell(null), '');
  assert.equal(escapeCsvCell(88.89), '88.89');
  assert.equal(escapeCsvCell('=CMD|\' /C calc\'!A0'), '\'=CMD|\' /C calc\'!A0');
  assert.equal(escapeCsvCell('  +SUM(A1:A2)'), '"\'  +SUM(A1:A2)"');
  assert.equal(escapeCsvCell('-1+2'), '\'-1+2');
  assert.equal(escapeCsvCell('@IMPORTXML("http://evil")'), '"\'@IMPORTXML(""http://evil"")"');
  assert.equal(escapeCsvCell('\t=1+1'), '"\'\t=1+1"');

  const dangerousEntry = normalizeStoredFeedbackRow(
    makeV2Row('00000000-0000-4000-8000-000000000777', {
      ratings: { overall_experience: 5 },
      choices: { ending_satisfaction: 'did_not_finish' },
      written: {
        stood_out_most: 'Loved Walter, "Elias", and\nthe atmosphere.',
        change_or_improve: '=HYPERLINK("https://evil.example","Click")',
        bugs_or_technical: null,
      },
    }),
  );

  const csv = serializeFeedbackEntriesToCsv([dangerousEntry]);
  const lines = csv.trim().split('\r\n');
  // Header + 1 multiline quoted record (splits across 2 physical lines because of embedded \n)
  assert.ok(lines[0].startsWith('id,created_at,schema_version,game_version,'));
  assert.ok(csv.includes('"Loved Walter, ""Elias"", and\nthe atmosphere."'));
  assert.ok(csv.includes('"\'=HYPERLINK(""https://evil.example"",""Click"")"'));
  // 'did_not_finish' has empty numeric cell next to it (not 0)
  assert.ok(csv.includes(',did_not_finish,,'));
});
