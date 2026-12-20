/**
 * Pure analytics, legacy normalization, filtering, pagination, and
 * formula-injection-safe CSV serialization for the PH10-A02 HRA Admin Console.
 *
 * Pure TypeScript — deterministic and 100% unit-tested in `tests/logic/`.
 */

import {
  createEmptyAnswersV2,
  ENDING_SATISFACTION_OPTIONS,
  EXPERIENCE_RATING_FIELDS,
  GAMEPLAY_CHOICE_FIELDS,
  getEndingSatisfactionNumeric,
  LEGACY_V1_SEPARATE_LABELS,
  WRITTEN_FEEDBACK_FIELDS,
  type ExperienceRatingKey,
  type FeedbackAnswersV2,
  type FeedbackDatabaseStoredRow,
  type GameplayChoiceKey,
  type LegacyOnlyFieldEntry,
  type PacingValue,
  type WrittenFeedbackKey,
} from '../feedback/schema';

export type NormalizedEndingCategory =
  | 'normal_shift_complete'
  | 'project_continuity'
  | 'unknown';

export interface NormalizedFeedbackEntry {
  readonly id: string;
  readonly createdAt: string;
  readonly createdAtMs: number;
  readonly schemaVersion: number;
  readonly gameVersion: string;
  readonly endingCategory: NormalizedEndingCategory;
  readonly rawEndingRoute: string | null;
  readonly verdictsCompleted: number;
  readonly accuracyPercent: number | null;
  readonly shiftDurationSeconds: number | null;
  readonly answers: FeedbackAnswersV2;
  readonly endingSatisfactionNumeric: number | null;
  readonly hasTechnicalIssue: boolean;
  readonly hasImprovementNote: boolean;
  readonly hasStandoutNote: boolean;
  readonly legacyFields: readonly LegacyOnlyFieldEntry[];
  readonly searchText: string;
}

export interface FeedbackFilterCriteria {
  readonly gameVersion: string; // 'all' or exact gameVersion string
  readonly includeDevAndPreview: boolean;
  readonly endingRoute: 'all' | NormalizedEndingCategory;
  readonly dateFrom: string; // '' or 'YYYY-MM-DD'
  readonly dateTo: string; // '' or 'YYYY-MM-DD'
  readonly overallRating: 'all' | '1' | '2' | '3' | '4' | '5' | 'unanswered';
  readonly searchQuery: string;
}

export const DEFAULT_FEEDBACK_FILTERS: FeedbackFilterCriteria = {
  gameVersion: 'all',
  includeDevAndPreview: false,
  endingRoute: 'all',
  dateFrom: '',
  dateTo: '',
  overallRating: 'all',
  searchQuery: '',
};

export function isNonProductionGameVersion(gameVersion: string): boolean {
  return /-(dev|preview)$/i.test(gameVersion.trim());
}

export interface NumericMeanMetric {
  readonly mean: number | null;
  readonly sampleSize: number;
}

export interface RatingBarSummary {
  readonly key: ExperienceRatingKey;
  readonly label: string;
  readonly mean: number | null;
  readonly sampleSize: number;
  readonly counts: Readonly<Record<1 | 2 | 3 | 4 | 5, number>>;
}

export interface ChoiceOptionCount {
  readonly value: string;
  readonly label: string;
  readonly count: number;
  readonly percentOfAnswered: number;
}

export interface ChoiceDistributionSummary {
  readonly key: Exclude<GameplayChoiceKey, 'ending_satisfaction'>;
  readonly question: string;
  readonly answeredCount: number;
  readonly unansweredCount: number;
  readonly options: readonly ChoiceOptionCount[];
}

export interface EndingSatisfactionSummary {
  readonly mean: number | null;
  readonly numericSampleSize: number;
  readonly didNotFinishCount: number;
  readonly unansweredCount: number;
  readonly countsByOption: readonly ChoiceOptionCount[];
}

export interface EndingRouteCount {
  readonly category: NormalizedEndingCategory;
  readonly label: string;
  readonly count: number;
  readonly percentOfTotal: number;
}

export interface FeedbackOverviewMetrics {
  readonly totalResponses: number;
  readonly overallExperience: NumericMeanMetric;
  readonly reportedAccuracy: NumericMeanMetric;
  readonly reportedShiftDuration: NumericMeanMetric;
  readonly technicalIssueCount: number;
  readonly ratingBars: readonly RatingBarSummary[];
  readonly endingDistribution: readonly EndingRouteCount[];
  readonly choiceDistributions: readonly ChoiceDistributionSummary[];
  readonly endingSatisfaction: EndingSatisfactionSummary;
  readonly recentSubmissions: readonly NormalizedFeedbackEntry[];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseValidRating(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5) {
    return value;
  }
  return null;
}

function parseNonEmptyText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseNullableAccuracy(value: number | string | null | undefined, verdictsCompleted: number): number | null {
  if (value === null || value === undefined || verdictsCompleted <= 0) return null;
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 100) return null;
  return Number(num.toFixed(2));
}

function parseNullableDuration(value: number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  return Math.round(value);
}

function mapLegacyPacing(raw: unknown): PacingValue | null {
  if (typeof raw !== 'string') return null;
  const norm = raw.trim().toLowerCase();
  if (norm === 'just_right' || norm === 'just right') return 'just_right';
  if (norm === 'too_fast' || norm === 'too fast') return 'too_fast';
  if (norm === 'too_slow' || norm === 'too slow' || norm.includes('slow') || norm.includes('dragged')) {
    return 'too_slow';
  }
  return null;
}

export function classifyEndingRoute(rawRoute: string | null | undefined): NormalizedEndingCategory {
  if (rawRoute === 'normal_shift_complete') return 'normal_shift_complete';
  if (rawRoute === 'project_continuity') return 'project_continuity';
  return 'unknown';
}

export function formatEndingRouteLabel(category: NormalizedEndingCategory | string | null): string {
  if (category === 'normal_shift_complete') return 'Normal Shift Complete';
  if (category === 'project_continuity') return 'Hidden — Project Continuity';
  return 'Other / Unknown';
}

export function formatDurationSeconds(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return 'Unavailable';
  }
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs}s`;
}

/**
 * Normalizes a database row from `feedback_submissions` (schema v2 or legacy v1).
 * Incompatible legacy v1 fields are kept separately labeled in `legacyFields`
 * rather than falsely merged into distinct v2 questions.
 */
export function normalizeStoredFeedbackRow(row: FeedbackDatabaseStoredRow): NormalizedFeedbackEntry {
  const answers = createEmptyAnswersV2();
  const legacyFields: LegacyOnlyFieldEntry[] = [];
  const rawAnswers = isPlainObject(row.answers) ? row.answers : {};
  const verdictsCompleted =
    typeof row.verdicts_completed === 'number' && Number.isInteger(row.verdicts_completed) && row.verdicts_completed >= 0
      ? row.verdicts_completed
      : 0;

  if (row.schema_version >= 2) {
    const rawRatings = isPlainObject(rawAnswers.ratings) ? rawAnswers.ratings : {};
    for (const field of EXPERIENCE_RATING_FIELDS) {
      answers.ratings[field.key] = parseValidRating(rawRatings[field.key]);
    }

    const rawChoices = isPlainObject(rawAnswers.choices) ? rawAnswers.choices : {};
    for (const field of GAMEPLAY_CHOICE_FIELDS) {
      const candidate = rawChoices[field.key];
      const allowed = field.options.some((o) => o.value === candidate);
      (answers.choices as unknown as Record<string, string | null>)[field.key] =
        typeof candidate === 'string' && allowed ? candidate : null;
    }

    const rawWritten = isPlainObject(rawAnswers.written) ? rawAnswers.written : {};
    for (const field of WRITTEN_FEEDBACK_FIELDS) {
      answers.written[field.key] = parseNonEmptyText(rawWritten[field.key]);
    }
  } else {
    // Legacy schema v1: normalize ONLY exact semantic matches; keep incompatible fields separate.
    const rawRatings = isPlainObject(rawAnswers.ratings) ? rawAnswers.ratings : rawAnswers;
    answers.ratings.overall_experience = parseValidRating(
      rawRatings.overall_experience ?? rawRatings.overall,
    );
    answers.ratings.characters_personalities = parseValidRating(
      rawRatings.characters_personalities ?? rawRatings.characters,
    );

    const rawChoices = isPlainObject(rawAnswers.choices) ? rawAnswers.choices : rawAnswers;
    answers.choices.pacing = mapLegacyPacing(rawChoices.pacing ?? rawChoices.pacingFeel);

    const rawWritten = isPlainObject(rawAnswers.written) ? rawAnswers.written : rawAnswers;
    answers.written.change_or_improve = parseNonEmptyText(
      rawWritten.change_or_improve ?? rawWritten.improvements,
    );

    for (const [legacyKey, legacyLabel] of Object.entries(LEGACY_V1_SEPARATE_LABELS)) {
      const sourceVal = rawRatings[legacyKey] ?? rawChoices[legacyKey] ?? rawWritten[legacyKey] ?? rawAnswers[legacyKey];
      const numeric = parseValidRating(sourceVal);
      if (numeric !== null) {
        legacyFields.push({ key: legacyKey, label: legacyLabel, value: numeric });
      } else {
        const text = parseNonEmptyText(sourceVal);
        if (text !== null) {
          legacyFields.push({ key: legacyKey, label: legacyLabel, value: text });
        }
      }
    }
  }

  const parsedMs = Date.parse(row.created_at);
  const createdAtMs = Number.isFinite(parsedMs) ? parsedMs : 0;
  const rawEndingRoute = typeof row.ending_route === 'string' && row.ending_route.trim()
    ? row.ending_route.trim()
    : null;

  const searchParts: string[] = [row.id, row.game_version];
  for (const field of WRITTEN_FEEDBACK_FIELDS) {
    const text = answers.written[field.key];
    if (text) searchParts.push(text);
  }
  for (const lf of legacyFields) {
    if (typeof lf.value === 'string') searchParts.push(lf.value);
  }

  return {
    id: row.id,
    createdAt: row.created_at,
    createdAtMs,
    schemaVersion: row.schema_version,
    gameVersion: row.game_version || 'unknown',
    endingCategory: classifyEndingRoute(rawEndingRoute),
    rawEndingRoute,
    verdictsCompleted,
    accuracyPercent: parseNullableAccuracy(row.accuracy_percent, verdictsCompleted),
    shiftDurationSeconds: parseNullableDuration(row.shift_duration_seconds),
    answers,
    endingSatisfactionNumeric: getEndingSatisfactionNumeric(answers.choices.ending_satisfaction),
    hasTechnicalIssue: answers.written.bugs_or_technical !== null,
    hasImprovementNote: answers.written.change_or_improve !== null,
    hasStandoutNote: answers.written.stood_out_most !== null,
    legacyFields,
    searchText: searchParts.join('\n').toLowerCase(),
  };
}

function parseDateFloorUtc(yyyyMmDd: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(yyyyMmDd)) return null;
  const ms = Date.parse(`${yyyyMmDd}T00:00:00.000Z`);
  return Number.isFinite(ms) ? ms : null;
}

function parseDateCeilingUtc(yyyyMmDd: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(yyyyMmDd)) return null;
  const ms = Date.parse(`${yyyyMmDd}T23:59:59.999Z`);
  return Number.isFinite(ms) ? ms : null;
}

export function hasActiveFilters(filters: FeedbackFilterCriteria): boolean {
  return (
    filters.gameVersion !== 'all' ||
    filters.includeDevAndPreview ||
    filters.endingRoute !== 'all' ||
    filters.dateFrom.trim() !== '' ||
    filters.dateTo.trim() !== '' ||
    filters.overallRating !== 'all' ||
    filters.searchQuery.trim() !== ''
  );
}

export function filterFeedbackEntries(
  entries: readonly NormalizedFeedbackEntry[],
  filters: FeedbackFilterCriteria,
): NormalizedFeedbackEntry[] {
  const fromMs = filters.dateFrom.trim() ? parseDateFloorUtc(filters.dateFrom.trim()) : null;
  const toMs = filters.dateTo.trim() ? parseDateCeilingUtc(filters.dateTo.trim()) : null;
  const query = filters.searchQuery.trim().toLowerCase();

  return entries.filter((entry) => {
    if (filters.gameVersion !== 'all') {
      if (entry.gameVersion !== filters.gameVersion) {
        return false;
      }
    } else if (!filters.includeDevAndPreview && isNonProductionGameVersion(entry.gameVersion)) {
      return false;
    }
    if (filters.endingRoute !== 'all' && entry.endingCategory !== filters.endingRoute) {
      return false;
    }
    if (fromMs !== null && entry.createdAtMs < fromMs) {
      return false;
    }
    if (toMs !== null && entry.createdAtMs > toMs) {
      return false;
    }
    if (filters.overallRating !== 'all') {
      const rating = entry.answers.ratings.overall_experience;
      if (filters.overallRating === 'unanswered') {
        if (rating !== null) return false;
      } else if (rating !== Number(filters.overallRating)) {
        return false;
      }
    }
    if (query.length > 0 && !entry.searchText.includes(query)) {
      return false;
    }
    return true;
  });
}

function computeMean(values: readonly (number | null)[]): NumericMeanMetric {
  let sum = 0;
  let count = 0;
  for (const val of values) {
    if (val !== null && Number.isFinite(val)) {
      sum += val;
      count += 1;
    }
  }
  return {
    mean: count > 0 ? Number((sum / count).toFixed(2)) : null,
    sampleSize: count,
  };
}

export function computeFeedbackOverview(
  filteredEntries: readonly NormalizedFeedbackEntry[],
): FeedbackOverviewMetrics {
  const sorted = [...filteredEntries].sort((a, b) => b.createdAtMs - a.createdAtMs);
  const totalResponses = sorted.length;

  const overallExperience = computeMean(
    sorted.map((e) => e.answers.ratings.overall_experience),
  );
  const reportedAccuracy = computeMean(sorted.map((e) => e.accuracyPercent));
  const reportedShiftDuration = computeMean(sorted.map((e) => e.shiftDurationSeconds));
  const technicalIssueCount = sorted.filter((e) => e.hasTechnicalIssue).length;

  const ratingBars: RatingBarSummary[] = EXPERIENCE_RATING_FIELDS.map((field) => {
    const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const values: (number | null)[] = [];
    for (const entry of sorted) {
      const val = entry.answers.ratings[field.key];
      values.push(val);
      if (val === 1 || val === 2 || val === 3 || val === 4 || val === 5) {
        counts[val] += 1;
      }
    }
    const metric = computeMean(values);
    return {
      key: field.key,
      label: field.label,
      mean: metric.mean,
      sampleSize: metric.sampleSize,
      counts,
    };
  });

  const endingBuckets: Record<NormalizedEndingCategory, number> = {
    normal_shift_complete: 0,
    project_continuity: 0,
    unknown: 0,
  };
  for (const entry of sorted) {
    endingBuckets[entry.endingCategory] += 1;
  }
  const endingCategories: NormalizedEndingCategory[] = [
    'normal_shift_complete',
    'project_continuity',
    'unknown',
  ];
  const endingDistribution: EndingRouteCount[] = endingCategories.map((category) => ({
    category,
    label: formatEndingRouteLabel(category),
    count: endingBuckets[category],
    percentOfTotal:
      totalResponses > 0
        ? Number(((100 * endingBuckets[category]) / totalResponses).toFixed(1))
        : 0,
  }));

  const nonEndingChoiceFields = GAMEPLAY_CHOICE_FIELDS.filter(
    (f): f is Exclude<(typeof GAMEPLAY_CHOICE_FIELDS)[number], { key: 'ending_satisfaction' }> =>
      f.key !== 'ending_satisfaction',
  );

  const choiceDistributions: ChoiceDistributionSummary[] = nonEndingChoiceFields.map((field) => {
    const countsMap = new Map<string, number>();
    for (const opt of field.options) countsMap.set(opt.value, 0);
    let answeredCount = 0;

    for (const entry of sorted) {
      const val = entry.answers.choices[field.key];
      if (val !== null && countsMap.has(val)) {
        countsMap.set(val, (countsMap.get(val) ?? 0) + 1);
        answeredCount += 1;
      }
    }

    return {
      key: field.key,
      question: field.question,
      answeredCount,
      unansweredCount: totalResponses - answeredCount,
      options: field.options.map((opt) => {
        const count = countsMap.get(opt.value) ?? 0;
        return {
          value: opt.value,
          label: opt.label,
          count,
          percentOfAnswered:
            answeredCount > 0 ? Number(((100 * count) / answeredCount).toFixed(1)) : 0,
        };
      }),
    };
  });

  // Ending satisfaction: numeric 1..5 average strictly excludes null and 'did_not_finish'
  const endingCountsMap = new Map<string, number>();
  for (const opt of ENDING_SATISFACTION_OPTIONS) endingCountsMap.set(opt.value, 0);
  let endingAnsweredTotal = 0;
  const endingNumericValues: (number | null)[] = [];

  for (const entry of sorted) {
    const val = entry.answers.choices.ending_satisfaction;
    if (val !== null && endingCountsMap.has(val)) {
      endingCountsMap.set(val, (endingCountsMap.get(val) ?? 0) + 1);
      endingAnsweredTotal += 1;
    }
    endingNumericValues.push(entry.endingSatisfactionNumeric);
  }
  const endingMeanMetric = computeMean(endingNumericValues);

  const endingSatisfaction: EndingSatisfactionSummary = {
    mean: endingMeanMetric.mean,
    numericSampleSize: endingMeanMetric.sampleSize,
    didNotFinishCount: endingCountsMap.get('did_not_finish') ?? 0,
    unansweredCount: totalResponses - endingAnsweredTotal,
    countsByOption: ENDING_SATISFACTION_OPTIONS.map((opt) => {
      const count = endingCountsMap.get(opt.value) ?? 0;
      return {
        value: opt.value,
        label: opt.label,
        count,
        percentOfAnswered:
          endingAnsweredTotal > 0
            ? Number(((100 * count) / endingAnsweredTotal).toFixed(1))
            : 0,
      };
    }),
  };

  return {
    totalResponses,
    overallExperience,
    reportedAccuracy,
    reportedShiftDuration,
    technicalIssueCount,
    ratingBars,
    endingDistribution,
    choiceDistributions,
    endingSatisfaction,
    recentSubmissions: sorted.slice(0, 8),
  };
}

export function getChoiceOptionDisplayLabel(
  key: GameplayChoiceKey,
  value: string | null,
): string {
  if (value === null) return 'Unanswered';
  const field = GAMEPLAY_CHOICE_FIELDS.find((f) => f.key === key);
  const found = field?.options.find((o) => o.value === value);
  return found ? found.label : value;
}

/**
 * Escapes a single CSV cell according to RFC 4180 and neutralizes spreadsheet
 * formula-injection payloads (`=`, `+`, `-`, `@`, Tab, CR — including after
 * leading whitespace) by prefixing an apostrophe `'`.
 */
export function escapeCsvCell(rawValue: string | number | null | undefined): string {
  if (rawValue === null || rawValue === undefined) {
    return '';
  }
  if (typeof rawValue === 'number') {
    return Number.isFinite(rawValue) ? String(rawValue) : '';
  }

  const hadOuterWhitespace = rawValue !== rawValue.trim();
  let text = rawValue;
  const trimmedLeading = text.replace(/^[ \n]+/, '');
  if (
    trimmedLeading.length > 0 &&
    /^[=+\-@]/.test(trimmedLeading)
  ) {
    text = `'${text}`;
  } else if (/^[\t\r]/.test(text)) {
    text = `'${text}`;
  }

  if (/[",\r\n]/.test(text) || hadOuterWhitespace) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export const FEEDBACK_CSV_HEADERS = [
  'id',
  'created_at',
  'schema_version',
  'game_version',
  'ending_route',
  'verdicts_completed',
  'accuracy_percent',
  'shift_duration_seconds',
  'overall_experience',
  'visuals_art_direction',
  'atmosphere_immersion',
  'characters_personalities',
  'story_narrative',
  'sound_music',
  'gameplay_mechanics',
  'controls_intuitiveness',
  'investigation_challenge',
  'pacing',
  'decisions_meaningful',
  'ending_satisfaction',
  'ending_satisfaction_numeric',
  'stood_out_most',
  'change_or_improve',
  'bugs_or_technical',
] as const;

export function serializeFeedbackEntriesToCsv(
  entries: readonly NormalizedFeedbackEntry[],
): string {
  const lines: string[] = [FEEDBACK_CSV_HEADERS.join(',')];

  for (const entry of entries) {
    const rowCells: (string | number | null)[] = [
      entry.id,
      entry.createdAt,
      entry.schemaVersion,
      entry.gameVersion,
      entry.rawEndingRoute,
      entry.verdictsCompleted,
      entry.accuracyPercent,
      entry.shiftDurationSeconds,
      entry.answers.ratings.overall_experience,
      entry.answers.ratings.visuals_art_direction,
      entry.answers.ratings.atmosphere_immersion,
      entry.answers.ratings.characters_personalities,
      entry.answers.ratings.story_narrative,
      entry.answers.ratings.sound_music,
      entry.answers.ratings.gameplay_mechanics,
      entry.answers.choices.controls_intuitiveness,
      entry.answers.choices.investigation_challenge,
      entry.answers.choices.pacing,
      entry.answers.choices.decisions_meaningful,
      entry.answers.choices.ending_satisfaction,
      entry.endingSatisfactionNumeric,
      entry.answers.written.stood_out_most,
      entry.answers.written.change_or_improve,
      entry.answers.written.bugs_or_technical,
    ];
    lines.push(rowCells.map(escapeCsvCell).join(','));
  }

  return `${lines.join('\r\n')}\r\n`;
}

export function paginateItems<T>(
  items: readonly T[],
  page: number,
  pageSize: number,
): {
  readonly items: readonly T[];
  readonly currentPage: number;
  readonly totalPages: number;
  readonly totalItems: number;
} {
  const safePageSize = Math.max(1, pageSize);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * safePageSize;
  return {
    items: items.slice(start, start + safePageSize),
    currentPage,
    totalPages,
    totalItems,
  };
}

export type WrittenIssueFilter = 'issues_and_improvements' | 'bugs_only' | 'improvements_only' | 'standout_only';

export function filterWrittenFeedbackEntries(
  entries: readonly NormalizedFeedbackEntry[],
  mode: WrittenIssueFilter,
): NormalizedFeedbackEntry[] {
  return entries.filter((entry) => {
    switch (mode) {
      case 'bugs_only':
        return entry.hasTechnicalIssue;
      case 'improvements_only':
        return entry.hasImprovementNote;
      case 'standout_only':
        return entry.hasStandoutNote;
      case 'issues_and_improvements':
      default:
        return entry.hasTechnicalIssue || entry.hasImprovementNote;
    }
  });
}

export const WRITTEN_FIELD_LABELS: Readonly<Record<WrittenFeedbackKey, string>> = Object.fromEntries(
  WRITTEN_FEEDBACK_FIELDS.map((f) => [f.key, f.label]),
) as Record<WrittenFeedbackKey, string>;
