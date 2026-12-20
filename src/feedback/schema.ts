/**
 * Shared PH10 feedback schema (v2), strict validator, boundary normalizer,
 * and legacy v1 compatibility reader.
 *
 * Pure TypeScript — safe to import in browser code, Vercel serverless
 * functions (`api/feedback.ts`), and Node logic tests.
 */

export const FEEDBACK_SCHEMA_VERSION = 2 as const;
export const GAME_RELEASE_VERSION = '0.1.0';
export const MAX_FEEDBACK_BODY_BYTES = 16_384;
export const MAX_WRITTEN_TEXT_LENGTH = 2_000;

export const ALLOWED_ENDING_ROUTES = [
  'normal_shift_complete',
  'project_continuity',
] as const;

export type KnownEndingRoute = (typeof ALLOWED_ENDING_ROUTES)[number];

export const EXPERIENCE_RATING_FIELDS = [
  { key: 'overall_experience', label: 'Overall experience' },
  { key: 'visuals_art_direction', label: 'Visuals and art direction' },
  { key: 'atmosphere_immersion', label: 'Atmosphere and immersion' },
  { key: 'characters_personalities', label: 'Characters and personalities' },
  { key: 'story_narrative', label: 'Story and narrative' },
  { key: 'sound_music', label: 'Sound design and music' },
  { key: 'gameplay_mechanics', label: 'Gameplay and investigation mechanics' },
] as const;

export type ExperienceRatingKey = (typeof EXPERIENCE_RATING_FIELDS)[number]['key'];

export const CONTROLS_INTUITIVENESS_OPTIONS = [
  { value: 'very_intuitive', label: 'Very intuitive' },
  { value: 'took_some_time', label: 'Took some time' },
  { value: 'confusing', label: 'Confusing' },
] as const;

export const INVESTIGATION_CHALLENGE_OPTIONS = [
  { value: 'too_easy', label: 'Too easy' },
  { value: 'just_right', label: 'Just right' },
  { value: 'too_difficult', label: 'Too difficult' },
] as const;

export const PACING_OPTIONS = [
  { value: 'too_slow', label: 'Too slow' },
  { value: 'just_right', label: 'Just right' },
  { value: 'too_fast', label: 'Too fast' },
] as const;

export const DECISIONS_MEANINGFUL_OPTIONS = [
  { value: 'definitely', label: 'Definitely' },
  { value: 'somewhat', label: 'Somewhat' },
  { value: 'rarely', label: 'Rarely' },
] as const;

export const ENDING_SATISFACTION_OPTIONS = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
  { value: '4', label: '4' },
  { value: '5', label: '5' },
  { value: 'did_not_finish', label: 'Did not finish' },
] as const;

export type ControlsIntuitivenessValue = (typeof CONTROLS_INTUITIVENESS_OPTIONS)[number]['value'];
export type InvestigationChallengeValue = (typeof INVESTIGATION_CHALLENGE_OPTIONS)[number]['value'];
export type PacingValue = (typeof PACING_OPTIONS)[number]['value'];
export type DecisionsMeaningfulValue = (typeof DECISIONS_MEANINGFUL_OPTIONS)[number]['value'];
export type EndingSatisfactionValue = (typeof ENDING_SATISFACTION_OPTIONS)[number]['value'];

export interface ChoiceFieldSpec<K extends string = string, V extends string = string> {
  readonly key: K;
  readonly question: string;
  readonly options: readonly { readonly value: V; readonly label: string }[];
}

export const GAMEPLAY_CHOICE_FIELDS = [
  {
    key: 'controls_intuitiveness',
    question: 'How intuitive were the controls and mechanics?',
    options: CONTROLS_INTUITIVENESS_OPTIONS,
  },
  {
    key: 'investigation_challenge',
    question: 'How challenging were the investigations?',
    options: INVESTIGATION_CHALLENGE_OPTIONS,
  },
  {
    key: 'pacing',
    question: 'How did the pacing feel?',
    options: PACING_OPTIONS,
  },
  {
    key: 'decisions_meaningful',
    question: 'Did your decisions feel meaningful?',
    options: DECISIONS_MEANINGFUL_OPTIONS,
  },
  {
    key: 'ending_satisfaction',
    question: 'How satisfied were you with the ending?',
    options: ENDING_SATISFACTION_OPTIONS,
  },
] as const;

export type GameplayChoiceKey = (typeof GAMEPLAY_CHOICE_FIELDS)[number]['key'];

export interface FeedbackChoiceAnswersV2 {
  controls_intuitiveness: ControlsIntuitivenessValue | null;
  investigation_challenge: InvestigationChallengeValue | null;
  pacing: PacingValue | null;
  decisions_meaningful: DecisionsMeaningfulValue | null;
  ending_satisfaction: EndingSatisfactionValue | null;
}

export const WRITTEN_FEEDBACK_FIELDS = [
  {
    key: 'stood_out_most',
    label: 'What stood out to you the most?',
    placeholder: 'Characters, artwork, story, atmosphere, or a particular moment...',
  },
  {
    key: 'change_or_improve',
    label: 'What would you change or improve?',
    placeholder: 'Visual inconsistencies, repetitive gameplay, frustrating mechanics, etc.',
  },
  {
    key: 'bugs_or_technical',
    label: 'Did you encounter any bugs or technical issues?',
    placeholder: 'Describe any bugs, performance problems or visual glitches...',
  },
] as const;

export type WrittenFeedbackKey = (typeof WRITTEN_FEEDBACK_FIELDS)[number]['key'];

export type FeedbackRatingAnswersV2 = Record<ExperienceRatingKey, number | null>;
export type FeedbackWrittenAnswersV2 = Record<WrittenFeedbackKey, string | null>;

export interface FeedbackAnswersV2 {
  readonly ratings: FeedbackRatingAnswersV2;
  readonly choices: FeedbackChoiceAnswersV2;
  readonly written: FeedbackWrittenAnswersV2;
}

export interface FeedbackShiftContext {
  readonly endingRoute: string | null;
  readonly verdictsCompleted: number;
  readonly accuracyPercent: number | null;
  readonly shiftDurationSeconds: number | null;
}

export interface FeedbackSubmissionRequest {
  readonly id: string;
  readonly schemaVersion: typeof FEEDBACK_SCHEMA_VERSION;
  readonly gameVersion: string;
  readonly answers: FeedbackAnswersV2;
  readonly context: FeedbackShiftContext;
}

export interface FeedbackDatabaseInsertRow {
  readonly id: string;
  readonly schema_version: number;
  readonly game_version: string;
  readonly answers: FeedbackAnswersV2;
  readonly ending_route: string | null;
  readonly verdicts_completed: number;
  readonly accuracy_percent: number | null;
  readonly shift_duration_seconds: number | null;
}

export interface FeedbackDatabaseStoredRow {
  readonly id: string;
  readonly created_at: string;
  readonly schema_version: number;
  readonly game_version: string;
  readonly answers: Record<string, unknown>;
  readonly ending_route: string | null;
  readonly verdicts_completed: number;
  readonly accuracy_percent: number | string | null;
  readonly shift_duration_seconds: number | null;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: string };

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const GAME_VERSION_REGEX = /^[A-Za-z0-9._+-]{1,64}$/;

const TOP_LEVEL_KEYS = new Set(['id', 'schemaVersion', 'gameVersion', 'answers', 'context']);
const ANSWERS_KEYS = new Set(['ratings', 'choices', 'written']);
const CONTEXT_KEYS = new Set([
  'endingRoute',
  'verdictsCompleted',
  'accuracyPercent',
  'shiftDurationSeconds',
]);

const RATING_KEY_SET = new Set<string>(EXPERIENCE_RATING_FIELDS.map((f) => f.key));
const WRITTEN_KEY_SET = new Set<string>(WRITTEN_FEEDBACK_FIELDS.map((f) => f.key));
const CHOICE_OPTIONS_MAP = new Map<string, ReadonlySet<string>>(
  GAMEPLAY_CHOICE_FIELDS.map((field) => [
    field.key,
    new Set<string>(field.options.map((opt) => opt.value)),
  ]),
);
const ENDING_ROUTE_SET = new Set<string>(ALLOWED_ENDING_ROUTES);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function findUnknownKey(obj: Record<string, unknown>, allowed: ReadonlySet<string>): string | null {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) return key;
  }
  return null;
}

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

/**
 * Extracts a numeric 1..5 ending satisfaction rating, strictly excluding
 * unanswered (`null`) and categorical `'did_not_finish'`.
 */
export function getEndingSatisfactionNumeric(
  value: EndingSatisfactionValue | string | null | undefined,
): number | null {
  if (value === '1' || value === '2' || value === '3' || value === '4' || value === '5') {
    return Number(value);
  }
  return null;
}

export function createEmptyAnswersV2(): FeedbackAnswersV2 {
  return {
    ratings: {
      overall_experience: null,
      visuals_art_direction: null,
      atmosphere_immersion: null,
      characters_personalities: null,
      story_narrative: null,
      sound_music: null,
      gameplay_mechanics: null,
    },
    choices: {
      controls_intuitiveness: null,
      investigation_challenge: null,
      pacing: null,
      decisions_meaningful: null,
      ending_satisfaction: null,
    },
    written: {
      stood_out_most: null,
      change_or_improve: null,
      bugs_or_technical: null,
    },
  };
}

export function hasAnyFeedbackAnswer(answers: FeedbackAnswersV2): boolean {
  for (const val of Object.values(answers.ratings)) {
    if (val !== null) return true;
  }
  for (const val of Object.values(answers.choices)) {
    if (val !== null) return true;
  }
  for (const val of Object.values(answers.written)) {
    if (val !== null && val.trim().length > 0) return true;
  }
  return false;
}

export function resolveServerGameVersion(
  clientVersion: string,
  vercelEnv?: string,
  configuredVersion?: string,
): string {
  const baseRaw = (configuredVersion?.trim() || clientVersion || GAME_RELEASE_VERSION).slice(0, 52);
  const base = GAME_VERSION_REGEX.test(baseRaw) ? baseRaw : GAME_RELEASE_VERSION;
  const env = vercelEnv?.trim().toLowerCase();
  if (!env || env === 'production') {
    return base;
  }
  const suffix = env === 'preview' ? '-preview' : '-dev';
  return base.endsWith(suffix) ? base : `${base}${suffix}`;
}

export function validateFeedbackSubmission(
  raw: unknown,
  options?: { vercelEnv?: string; configuredGameVersion?: string },
): ValidationResult<FeedbackDatabaseInsertRow> {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Feedback payload must be a JSON object.' };
  }

  const unknownTop = findUnknownKey(raw, TOP_LEVEL_KEYS);
  if (unknownTop !== null) {
    return { ok: false, error: `Unsupported field: ${unknownTop}.` };
  }

  if (!isValidUuid(raw.id)) {
    return { ok: false, error: 'Invalid submission UUID.' };
  }
  const normalizedId = raw.id.toLowerCase();

  if (raw.schemaVersion !== FEEDBACK_SCHEMA_VERSION) {
    return { ok: false, error: `Unsupported schemaVersion. Expected ${FEEDBACK_SCHEMA_VERSION}.` };
  }

  let clientGameVersion = GAME_RELEASE_VERSION;
  if (raw.gameVersion !== undefined && raw.gameVersion !== null) {
    if (typeof raw.gameVersion !== 'string' || !GAME_VERSION_REGEX.test(raw.gameVersion.trim())) {
      return { ok: false, error: 'Invalid gameVersion format.' };
    }
    clientGameVersion = raw.gameVersion.trim();
  }
  const normalizedGameVersion = resolveServerGameVersion(
    clientGameVersion,
    options?.vercelEnv,
    options?.configuredGameVersion,
  );

  if (!isPlainObject(raw.answers)) {
    return { ok: false, error: 'Missing or invalid answers object.' };
  }
  const unknownAnswersKey = findUnknownKey(raw.answers, ANSWERS_KEYS);
  if (unknownAnswersKey !== null) {
    return { ok: false, error: `Unsupported answers group: ${unknownAnswersKey}.` };
  }

  const rawRatings = raw.answers.ratings ?? {};
  if (!isPlainObject(rawRatings)) {
    return { ok: false, error: 'ratings must be an object.' };
  }
  const unknownRatingKey = findUnknownKey(rawRatings, RATING_KEY_SET);
  if (unknownRatingKey !== null) {
    return { ok: false, error: `Unsupported rating key: ${unknownRatingKey}.` };
  }

  const ratings = createEmptyAnswersV2().ratings;
  for (const field of EXPERIENCE_RATING_FIELDS) {
    const val = rawRatings[field.key];
    if (val === undefined || val === null) {
      ratings[field.key] = null;
      continue;
    }
    if (typeof val !== 'number' || !Number.isInteger(val) || val < 1 || val > 5) {
      return { ok: false, error: `Rating ${field.key} must be an integer from 1 to 5 or null.` };
    }
    ratings[field.key] = val;
  }

  const rawChoices = raw.answers.choices ?? {};
  if (!isPlainObject(rawChoices)) {
    return { ok: false, error: 'choices must be an object.' };
  }
  for (const key of Object.keys(rawChoices)) {
    if (!CHOICE_OPTIONS_MAP.has(key)) {
      return { ok: false, error: `Unsupported choice key: ${key}.` };
    }
  }

  const choices = createEmptyAnswersV2().choices;
  for (const field of GAMEPLAY_CHOICE_FIELDS) {
    const val = rawChoices[field.key];
    if (val === undefined || val === null) {
      (choices as unknown as Record<string, string | null>)[field.key] = null;
      continue;
    }
    const allowedSet = CHOICE_OPTIONS_MAP.get(field.key)!;
    if (typeof val !== 'string' || !allowedSet.has(val)) {
      return { ok: false, error: `Invalid option for ${field.key}.` };
    }
    (choices as unknown as Record<string, string | null>)[field.key] = val;
  }

  const rawWritten = raw.answers.written ?? {};
  if (!isPlainObject(rawWritten)) {
    return { ok: false, error: 'written must be an object.' };
  }
  const unknownWrittenKey = findUnknownKey(rawWritten, WRITTEN_KEY_SET);
  if (unknownWrittenKey !== null) {
    return { ok: false, error: `Unsupported written key: ${unknownWrittenKey}.` };
  }

  const written = createEmptyAnswersV2().written;
  for (const field of WRITTEN_FEEDBACK_FIELDS) {
    const val = rawWritten[field.key];
    if (val === undefined || val === null) {
      written[field.key] = null;
      continue;
    }
    if (typeof val !== 'string') {
      return { ok: false, error: `Written field ${field.key} must be a string or null.` };
    }
    if (val.includes('\u0000')) {
      return { ok: false, error: `Written field ${field.key} contains invalid control characters.` };
    }
    const trimmed = val.trim();
    if (trimmed.length > MAX_WRITTEN_TEXT_LENGTH) {
      return {
        ok: false,
        error: `Written field ${field.key} exceeds ${MAX_WRITTEN_TEXT_LENGTH} characters.`,
      };
    }
    written[field.key] = trimmed.length > 0 ? trimmed : null;
  }

  const normalizedAnswers: FeedbackAnswersV2 = { ratings, choices, written };
  if (!hasAnyFeedbackAnswer(normalizedAnswers)) {
    return { ok: false, error: 'Please answer at least one question before submitting.' };
  }

  const rawContext = raw.context ?? {};
  if (!isPlainObject(rawContext)) {
    return { ok: false, error: 'context must be an object.' };
  }
  const unknownContextKey = findUnknownKey(rawContext, CONTEXT_KEYS);
  if (unknownContextKey !== null) {
    return { ok: false, error: `Unsupported context key: ${unknownContextKey}.` };
  }

  let endingRoute: string | null = null;
  if (rawContext.endingRoute !== undefined && rawContext.endingRoute !== null) {
    if (typeof rawContext.endingRoute !== 'string' || !ENDING_ROUTE_SET.has(rawContext.endingRoute)) {
      return { ok: false, error: 'Invalid context.endingRoute.' };
    }
    endingRoute = rawContext.endingRoute;
  }

  let verdictsCompleted = 0;
  if (rawContext.verdictsCompleted !== undefined && rawContext.verdictsCompleted !== null) {
    if (
      typeof rawContext.verdictsCompleted !== 'number' ||
      !Number.isInteger(rawContext.verdictsCompleted) ||
      rawContext.verdictsCompleted < 0 ||
      rawContext.verdictsCompleted > 20
    ) {
      return { ok: false, error: 'Invalid context.verdictsCompleted.' };
    }
    verdictsCompleted = rawContext.verdictsCompleted;
  }

  let accuracyPercent: number | null = null;
  if (rawContext.accuracyPercent !== undefined && rawContext.accuracyPercent !== null) {
    if (
      typeof rawContext.accuracyPercent !== 'number' ||
      !Number.isFinite(rawContext.accuracyPercent) ||
      rawContext.accuracyPercent < 0 ||
      rawContext.accuracyPercent > 100
    ) {
      return { ok: false, error: 'Invalid context.accuracyPercent.' };
    }
    accuracyPercent = verdictsCompleted > 0 ? Number(rawContext.accuracyPercent.toFixed(2)) : null;
  }

  let shiftDurationSeconds: number | null = null;
  if (rawContext.shiftDurationSeconds !== undefined && rawContext.shiftDurationSeconds !== null) {
    if (
      typeof rawContext.shiftDurationSeconds !== 'number' ||
      !Number.isFinite(rawContext.shiftDurationSeconds) ||
      rawContext.shiftDurationSeconds < 0 ||
      rawContext.shiftDurationSeconds > 864_000
    ) {
      return { ok: false, error: 'Invalid context.shiftDurationSeconds.' };
    }
    shiftDurationSeconds = Math.round(rawContext.shiftDurationSeconds);
  }

  return {
    ok: true,
    value: {
      id: normalizedId,
      schema_version: FEEDBACK_SCHEMA_VERSION,
      game_version: normalizedGameVersion,
      answers: normalizedAnswers,
      ending_route: endingRoute,
      verdicts_completed: verdictsCompleted,
      accuracy_percent: accuracyPercent,
      shift_duration_seconds: shiftDurationSeconds,
    },
  };
}

function normalizeStoredAccuracy(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? Number(parsed.toFixed(2)) : null;
}

/**
 * Compares an existing stored database row against a validated retry payload
 * so identical retries acknowledge idempotently while conflicting UUID reuse
 * is rejected with 409 Conflict.
 */
export function areStoredRowsEquivalent(
  existing: Pick<
    FeedbackDatabaseStoredRow,
    | 'schema_version'
    | 'answers'
    | 'ending_route'
    | 'verdicts_completed'
    | 'accuracy_percent'
    | 'shift_duration_seconds'
  >,
  incoming: FeedbackDatabaseInsertRow,
): boolean {
  if (existing.schema_version !== incoming.schema_version) return false;
  if ((existing.ending_route ?? null) !== incoming.ending_route) return false;
  if (existing.verdicts_completed !== incoming.verdicts_completed) return false;
  if (normalizeStoredAccuracy(existing.accuracy_percent) !== incoming.accuracy_percent) return false;
  if ((existing.shift_duration_seconds ?? null) !== incoming.shift_duration_seconds) return false;

  const existingAnswers = existing.answers;
  if (!isPlainObject(existingAnswers)) return false;

  const er = isPlainObject(existingAnswers.ratings) ? existingAnswers.ratings : {};
  for (const field of EXPERIENCE_RATING_FIELDS) {
    if ((er[field.key] ?? null) !== incoming.answers.ratings[field.key]) return false;
  }

  const ec = isPlainObject(existingAnswers.choices) ? existingAnswers.choices : {};
  for (const field of GAMEPLAY_CHOICE_FIELDS) {
    if ((ec[field.key] ?? null) !== incoming.answers.choices[field.key]) return false;
  }

  const ew = isPlainObject(existingAnswers.written) ? existingAnswers.written : {};
  for (const field of WRITTEN_FEEDBACK_FIELDS) {
    if ((ew[field.key] ?? null) !== incoming.answers.written[field.key]) return false;
  }

  return true;
}

/**
 * Preserves legacy v1 fields separately when displaying historical records,
 * normalizing only questions whose wording/meaning genuinely matches v2.
 */
export interface LegacyOnlyFieldEntry {
  readonly key: string;
  readonly label: string;
  readonly value: string | number;
}

export const LEGACY_V1_SEPARATE_LABELS: Readonly<Record<string, string>> = {
  engagement: 'Engagement & pacing (Legacy v1 rating)',
  visuals: 'Visuals, setting & atmosphere (Legacy v1 combined rating)',
  story: 'Story & lore (Legacy v1 rating)',
  loreExplored: 'Lore explored (Legacy v1)',
  draggedOrWeird: 'Dragged out or awkward moments (Legacy v1)',
};
