import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createEmptyAnswersV2,
  FEEDBACK_SCHEMA_VERSION,
  getEndingSatisfactionNumeric,
  MAX_FEEDBACK_BODY_BYTES,
  MAX_WRITTEN_TEXT_LENGTH,
  resolveServerGameVersion,
  validateFeedbackSubmission,
  type FeedbackDatabaseInsertRow,
  type FeedbackDatabaseStoredRow,
} from '../../src/feedback/schema';
import {
  computeEphemeralSourceBucket,
  processFeedbackHttpRequest,
  type FeedbackPersistenceStore,
  type FeedbackServerEnv,
} from '../../src/feedback/serverCore';
import {
  LOCAL_FEEDBACK_STORAGE_KEY,
  submitFeedbackToServer,
  type FetchLikeResponse,
  type StorageLike,
} from '../../src/feedback/clientSubmission';

const SAMPLE_UUID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const SECOND_UUID = '8c1a2e41-9d42-4c11-8f22-112233445566';

const VALID_SERVER_ENV: FeedbackServerEnv = {
  supabaseUrl: 'https://example-project.supabase.co',
  supabaseSecretKey: 'sb_secret_test_only_placeholder_key',
  rateLimitSalt: 'unit-test-salt-value',
  vercelEnv: 'production',
  configuredGameVersion: '0.1.0',
  nowUtcDate: '2026-12-20',
};

function createMemoryStorage(initial?: Record<string, string>): StorageLike & { dump(): Record<string, string> } {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

function createInMemoryPersistenceStore() {
  const rows = new Map<string, FeedbackDatabaseStoredRow>();
  let rateLimitAllowed = true;
  let rateLimitHits = 0;
  const seenBuckets: string[] = [];

  const store: FeedbackPersistenceStore = {
    async checkRateLimit(sourceBucket: string) {
      rateLimitHits += 1;
      seenBuckets.push(sourceBucket);
      return {
        allowed: rateLimitAllowed,
        reason: rateLimitAllowed ? null : 'source_rate_limit',
        retryAfterSeconds: rateLimitAllowed ? 0 : 900,
      };
    },
    async insertOrFetchConflict(row: FeedbackDatabaseInsertRow) {
      const existing = rows.get(row.id);
      if (existing) {
        return { kind: 'conflict', existing };
      }
      // Simulate Postgres numeric(5, 2) returning stringified decimal from PostgREST
      rows.set(row.id, {
        id: row.id,
        created_at: '2026-12-20T10:00:00.000Z',
        schema_version: row.schema_version,
        game_version: row.game_version,
        answers: JSON.parse(JSON.stringify(row.answers)) as Record<string, unknown>,
        ending_route: row.ending_route,
        verdicts_completed: row.verdicts_completed,
        accuracy_percent: row.accuracy_percent !== null ? row.accuracy_percent.toFixed(2) : null,
        shift_duration_seconds: row.shift_duration_seconds,
      });
      return { kind: 'inserted' };
    },
  };

  return {
    store,
    rows,
    seenBuckets,
    getRateLimitHits: () => rateLimitHits,
    setRateLimitAllowed: (allowed: boolean) => {
      rateLimitAllowed = allowed;
    },
  };
}

test('schema v2 validates partial & full submissions, preserves nulls (never 0), and isolates did_not_finish', () => {
  // Partial submission (only 1 rating answered on Sheet 1; all 14 others null)
  const partialAnswers = createEmptyAnswersV2();
  partialAnswers.ratings.overall_experience = 4;

  const partialResult = validateFeedbackSubmission({
    id: SAMPLE_UUID.toUpperCase(),
    schemaVersion: FEEDBACK_SCHEMA_VERSION,
    gameVersion: '0.1.0',
    answers: partialAnswers,
    context: {
      endingRoute: 'normal_shift_complete',
      verdictsCompleted: 9,
      accuracyPercent: 88.888,
      shiftDurationSeconds: 1425.4,
    },
  });

  assert.equal(partialResult.ok, true);
  if (partialResult.ok) {
    assert.equal(partialResult.value.id, SAMPLE_UUID);
    assert.equal(partialResult.value.answers.ratings.overall_experience, 4);
    assert.equal(partialResult.value.answers.ratings.visuals_art_direction, null);
    assert.equal(partialResult.value.answers.choices.ending_satisfaction, null);
    assert.equal(partialResult.value.answers.written.bugs_or_technical, null);
    assert.equal(partialResult.value.accuracy_percent, 88.89);
    assert.equal(partialResult.value.shift_duration_seconds, 1425);
  }

  // Categorical 'did_not_finish' is never treated as 0
  const dnfAnswers = createEmptyAnswersV2();
  dnfAnswers.choices.ending_satisfaction = 'did_not_finish';
  const dnfResult = validateFeedbackSubmission(
    {
      id: SECOND_UUID,
      schemaVersion: FEEDBACK_SCHEMA_VERSION,
      answers: dnfAnswers,
      context: {
        endingRoute: 'project_continuity',
        verdictsCompleted: 0,
        accuracyPercent: null,
        shiftDurationSeconds: null,
      },
    },
    { vercelEnv: 'preview', configuredGameVersion: '0.1.0' },
  );
  assert.equal(dnfResult.ok, true);
  if (dnfResult.ok) {
    assert.equal(dnfResult.value.game_version, '0.1.0-preview');
    assert.equal(dnfResult.value.answers.choices.ending_satisfaction, 'did_not_finish');
    assert.equal(
      getEndingSatisfactionNumeric(dnfResult.value.answers.choices.ending_satisfaction),
      null,
    );
    assert.equal(dnfResult.value.accuracy_percent, null);
  }
  assert.equal(getEndingSatisfactionNumeric('5'), 5);
  assert.equal(getEndingSatisfactionNumeric(null), null);

  // Full 15-question submission with whitespace trimming
  const fullResult = validateFeedbackSubmission({
    id: SAMPLE_UUID,
    schemaVersion: 2,
    gameVersion: '0.1.0',
    answers: {
      ratings: {
        overall_experience: 5,
        visuals_art_direction: 5,
        atmosphere_immersion: 4,
        characters_personalities: 5,
        story_narrative: 5,
        sound_music: 4,
        gameplay_mechanics: 4,
      },
      choices: {
        controls_intuitiveness: 'very_intuitive',
        investigation_challenge: 'just_right',
        pacing: 'just_right',
        decisions_meaningful: 'definitely',
        ending_satisfaction: '5',
      },
      written: {
        stood_out_most: '  Walter Finch and the ending reveal.  ',
        change_or_improve: '   ',
        bugs_or_technical: 'None encountered.',
      },
    },
    context: {
      endingRoute: 'project_continuity',
      verdictsCompleted: 8,
      accuracyPercent: 0,
      shiftDurationSeconds: 980,
    },
  });
  assert.equal(fullResult.ok, true);
  if (fullResult.ok) {
    assert.equal(fullResult.value.answers.written.stood_out_most, 'Walter Finch and the ending reveal.');
    assert.equal(fullResult.value.answers.written.change_or_improve, null);
    assert.equal(fullResult.value.accuracy_percent, 0);
  }
});

test('schema v2 rejects blank submissions, out-of-range ratings, extra/PII fields, and oversized text', () => {
  // Completely unanswered (all 15 null) rejected
  const blank = validateFeedbackSubmission({
    id: SAMPLE_UUID,
    schemaVersion: 2,
    answers: createEmptyAnswersV2(),
    context: {},
  });
  assert.equal(blank.ok, false);

  // Rating 0 or 6 rejected
  const zeroRating = createEmptyAnswersV2();
  zeroRating.ratings.overall_experience = 0;
  assert.equal(
    validateFeedbackSubmission({ id: SAMPLE_UUID, schemaVersion: 2, answers: zeroRating, context: {} }).ok,
    false,
  );

  const floatRating = createEmptyAnswersV2();
  floatRating.ratings.overall_experience = 3.5;
  assert.equal(
    validateFeedbackSubmission({ id: SAMPLE_UUID, schemaVersion: 2, answers: floatRating, context: {} }).ok,
    false,
  );

  // Unapproved / PII top-level field rejected
  const validOne = createEmptyAnswersV2();
  validOne.ratings.overall_experience = 5;
  assert.equal(
    validateFeedbackSubmission({
      id: SAMPLE_UUID,
      schemaVersion: 2,
      email: 'player@example.com',
      answers: validOne,
      context: {},
    }).ok,
    false,
  );

  // Overlong written comment rejected
  const overlong = createEmptyAnswersV2();
  overlong.written.stood_out_most = 'x'.repeat(MAX_WRITTEN_TEXT_LENGTH + 1);
  assert.equal(
    validateFeedbackSubmission({ id: SAMPLE_UUID, schemaVersion: 2, answers: overlong, context: {} }).ok,
    false,
  );

  // Out-of-bounds accuracy rejected
  assert.equal(
    validateFeedbackSubmission({
      id: SAMPLE_UUID,
      schemaVersion: 2,
      answers: validOne,
      context: { verdictsCompleted: 9, accuracyPercent: 101 },
    }).ok,
    false,
  );

  // Environment tagging helper
  assert.equal(resolveServerGameVersion('0.1.0', 'production'), '0.1.0');
  assert.equal(resolveServerGameVersion('0.1.0', 'preview'), '0.1.0-preview');
  assert.equal(resolveServerGameVersion('0.1.0', 'development'), '0.1.0-dev');
});

test('serverless handler enforces method/size/config guards, deduplicates identical retries, and rejects UUID conflicts', async () => {
  const mem = createInMemoryPersistenceStore();

  // 1. GET is rejected (never reads or leaks feedback)
  const getRes = await processFeedbackHttpRequest(
    { method: 'GET', contentType: 'application/json', rawBodyBytes: 0, rawBodyText: '', clientIp: '203.0.113.10' },
    VALID_SERVER_ENV,
    () => mem.store,
  );
  assert.equal(getRes.status, 405);
  assert.equal(getRes.headers.Allow, 'POST');

  // 2. Oversized body is rejected with 413
  const largeRes = await processFeedbackHttpRequest(
    {
      method: 'POST',
      contentType: 'application/json',
      rawBodyBytes: MAX_FEEDBACK_BODY_BYTES + 1,
      rawBodyText: '',
      clientIp: '203.0.113.10',
    },
    VALID_SERVER_ENV,
    () => mem.store,
  );
  assert.equal(largeRes.status, 413);

  // 3. Accidental publishable key in SUPABASE_SECRET_KEY fails closed with 503
  const answers = createEmptyAnswersV2();
  answers.ratings.overall_experience = 5;
  answers.written.stood_out_most = 'Atmospheric art and sound.';
  const validPayloadText = JSON.stringify({
    id: SAMPLE_UUID,
    schemaVersion: 2,
    gameVersion: '0.1.0',
    answers,
    context: {
      endingRoute: 'normal_shift_complete',
      verdictsCompleted: 9,
      accuracyPercent: 88.89,
      shiftDurationSeconds: 1310,
    },
  });

  const misconfigRes = await processFeedbackHttpRequest(
    {
      method: 'POST',
      contentType: 'application/json',
      rawBodyBytes: validPayloadText.length,
      rawBodyText: validPayloadText,
      clientIp: '203.0.113.10',
    },
    { ...VALID_SERVER_ENV, supabaseSecretKey: 'sb_publishable_wrong_key' },
    () => mem.store,
  );
  assert.equal(misconfigRes.status, 503);

  // 4. First valid submission inserts (201) and stores zero IP fields
  const firstRes = await processFeedbackHttpRequest(
    {
      method: 'POST',
      contentType: 'application/json',
      rawBodyBytes: validPayloadText.length,
      rawBodyText: validPayloadText,
      clientIp: '203.0.113.10',
    },
    VALID_SERVER_ENV,
    () => mem.store,
  );
  assert.equal(firstRes.status, 201);
  assert.equal(firstRes.body.ok, true);
  assert.equal(firstRes.body.deduplicated, false);
  assert.equal(mem.rows.size, 1);
  const storedRow = mem.rows.get(SAMPLE_UUID)!;
  assert.equal('clientIp' in storedRow, false);
  assert.equal(JSON.stringify(storedRow).includes('203.0.113.10'), false);
  assert.equal(mem.seenBuckets[0]?.length, 32);
  assert.equal(mem.seenBuckets[0]?.includes('203.0.113.10'), false);

  // 5. Legitimate identical retry with same UUID acknowledges (200) without duplicate row
  const retryRes = await processFeedbackHttpRequest(
    {
      method: 'POST',
      contentType: 'application/json',
      rawBodyBytes: validPayloadText.length,
      rawBodyText: validPayloadText,
      clientIp: '203.0.113.10',
    },
    VALID_SERVER_ENV,
    () => mem.store,
  );
  assert.equal(retryRes.status, 200);
  assert.equal(retryRes.body.ok, true);
  assert.equal(retryRes.body.deduplicated, true);
  assert.equal(mem.rows.size, 1);

  // 6. Conflicting reuse of same UUID with altered answers returns 409 Conflict
  const tamperedAnswers = createEmptyAnswersV2();
  tamperedAnswers.ratings.overall_experience = 1;
  const conflictPayloadText = JSON.stringify({
    id: SAMPLE_UUID,
    schemaVersion: 2,
    gameVersion: '0.1.0',
    answers: tamperedAnswers,
    context: {
      endingRoute: 'normal_shift_complete',
      verdictsCompleted: 9,
      accuracyPercent: 88.89,
      shiftDurationSeconds: 1310,
    },
  });
  const conflictRes = await processFeedbackHttpRequest(
    {
      method: 'POST',
      contentType: 'application/json',
      rawBodyBytes: conflictPayloadText.length,
      rawBodyText: conflictPayloadText,
      clientIp: '203.0.113.10',
    },
    VALID_SERVER_ENV,
    () => mem.store,
  );
  assert.equal(conflictRes.status, 409);
  assert.equal(mem.rows.size, 1);

  // 7. Rate-limit rejection returns 429 with Retry-After
  mem.setRateLimitAllowed(false);
  const rlRes = await processFeedbackHttpRequest(
    {
      method: 'POST',
      contentType: 'application/json',
      rawBodyBytes: validPayloadText.length,
      rawBodyText: validPayloadText,
      clientIp: '203.0.113.10',
    },
    VALID_SERVER_ENV,
    () => mem.store,
  );
  assert.equal(rlRes.status, 429);
  assert.equal(rlRes.headers['Retry-After'], '900');

  // 8. Daily rotating HMAC bucket changes across UTC dates
  const day1 = await computeEphemeralSourceBucket('203.0.113.10', 'secret-salt', '2026-12-20');
  const day2 = await computeEphemeralSourceBucket('203.0.113.10', 'secret-salt', '2026-12-21');
  assert.equal(day1.length, 32);
  assert.notEqual(day1, day2);
});

test('client submission preserves old local records, rejects fake HTML dev success, and marks uploaded only after server ack', async () => {
  const legacyRecord = {
    submittedAt: '2026-12-19T12:00:00.000Z',
    ratings: { overall: 5 },
    loreExplored: 'Thoroughly',
  };
  const storage = createMemoryStorage({
    [LOCAL_FEEDBACK_STORAGE_KEY]: JSON.stringify([legacyRecord]),
  });

  const answers = createEmptyAnswersV2();
  answers.ratings.visuals_art_direction = 5;

  const fetchCalls: string[] = [];

  // 1. Simulate local Vite dev returning HTML index fallback instead of JSON API -> must NOT claim fake success
  const htmlFallbackResult = await submitFeedbackToServer({
    submissionId: SAMPLE_UUID,
    answers,
    context: {
      endingRoute: 'normal_shift_complete',
      verdictsCompleted: 9,
      accuracyPercent: 100,
      shiftDurationSeconds: 1200,
    },
    storage,
    fetchImpl: async (url, init): Promise<FetchLikeResponse> => {
      fetchCalls.push(`${url}:${init.body}`);
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'text/html; charset=utf-8' },
        json: async () => ({}),
      };
    },
  });

  assert.equal(htmlFallbackResult.ok, false);
  if (!htmlFallbackResult.ok) {
    assert.equal(htmlFallbackResult.kind, 'unavailable');
  }

  // Verify legacy local record is untouched (and never uploaded) while current submission is stored once as 'pending'
  assert.equal(fetchCalls.length, 1);
  const afterFailureList = JSON.parse(storage.getItem(LOCAL_FEEDBACK_STORAGE_KEY)!) as Array<Record<string, unknown>>;
  assert.equal(afterFailureList.length, 2);
  assert.deepEqual(afterFailureList[0], legacyRecord);
  assert.equal(afterFailureList[1].id, SAMPLE_UUID);
  assert.equal(afterFailureList[1].deliveryStatus, 'pending');
  assert.equal(afterFailureList[1].uploadedAt, null);

  // 2. Retry with identical UUID -> server acknowledges -> local record updates in-place to 'uploaded'
  const ackResult = await submitFeedbackToServer({
    submissionId: SAMPLE_UUID,
    answers,
    context: {
      endingRoute: 'normal_shift_complete',
      verdictsCompleted: 9,
      accuracyPercent: 100,
      shiftDurationSeconds: 1200,
    },
    storage,
    fetchImpl: async (): Promise<FetchLikeResponse> => ({
      ok: true,
      status: 201,
      headers: { get: () => 'application/json; charset=utf-8' },
      json: async () => ({ ok: true, id: SAMPLE_UUID, deduplicated: false }),
    }),
  });

  assert.equal(ackResult.ok, true);
  const afterSuccessList = JSON.parse(storage.getItem(LOCAL_FEEDBACK_STORAGE_KEY)!) as Array<Record<string, unknown>>;
  assert.equal(afterSuccessList.length, 2);
  assert.deepEqual(afterSuccessList[0], legacyRecord);
  assert.equal(afterSuccessList[1].id, SAMPLE_UUID);
  assert.equal(afterSuccessList[1].deliveryStatus, 'uploaded');
  assert.equal(typeof afterSuccessList[1].uploadedAt, 'string');
});
