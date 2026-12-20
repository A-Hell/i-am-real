import {
  FEEDBACK_SCHEMA_VERSION,
  GAME_RELEASE_VERSION,
  isValidUuid,
  validateFeedbackSubmission,
  type FeedbackAnswersV2,
  type FeedbackShiftContext,
  type FeedbackSubmissionRequest,
} from './schema';

export const LOCAL_FEEDBACK_STORAGE_KEY = 'iar_feedback_submissions_v1';
export const DEFAULT_FEEDBACK_ENDPOINT = '/api/feedback';
const MAX_LOCAL_FEEDBACK_RECORDS = 50;

export type LocalFeedbackDeliveryStatus = 'pending' | 'uploaded';

export interface LocalFeedbackBackupEntry {
  readonly id: string;
  readonly schemaVersion: typeof FEEDBACK_SCHEMA_VERSION;
  readonly gameVersion: string;
  readonly createdAtLocal: string;
  readonly deliveryStatus: LocalFeedbackDeliveryStatus;
  readonly uploadedAt: string | null;
  readonly answers: FeedbackAnswersV2;
  readonly context: FeedbackShiftContext;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface FetchLikeResponse {
  readonly ok: boolean;
  readonly status: number;
  readonly headers: { get(name: string): string | null };
  json(): Promise<unknown>;
}

export type FetchLike = (
  input: string,
  init: {
    method: string;
    headers: Record<string, string>;
    body: string;
  },
) => Promise<FetchLikeResponse>;

export type ClientSubmitResult =
  | { readonly ok: true; readonly id: string; readonly deduplicated: boolean }
  | {
      readonly ok: false;
      readonly kind: 'validation' | 'unavailable' | 'rate_limited' | 'conflict' | 'network';
      readonly message: string;
    };

export function generateSubmissionUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().toLowerCase();
  }
  // RFC 4122 v4 fallback using crypto.getRandomValues
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Upserts ONLY the current submission entry by `id` in local backup storage.
 * Preserves all older local-only or historical records untouched and never
 * triggers background uploads of old records.
 */
export function upsertLocalFeedbackBackup(
  storage: StorageLike | null | undefined,
  entry: LocalFeedbackBackupEntry,
): void {
  if (!storage) return;
  try {
    const raw = storage.getItem(LOCAL_FEEDBACK_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const existingList = Array.isArray(parsed) ? [...parsed] : [];

    const idx = existingList.findIndex(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        (item as { id?: unknown }).id === entry.id,
    );

    if (idx >= 0) {
      const prior = existingList[idx] as Partial<LocalFeedbackBackupEntry>;
      existingList[idx] = {
        ...entry,
        createdAtLocal:
          typeof prior.createdAtLocal === 'string' ? prior.createdAtLocal : entry.createdAtLocal,
      };
    } else {
      existingList.push(entry);
    }

    storage.setItem(
      LOCAL_FEEDBACK_STORAGE_KEY,
      JSON.stringify(existingList.slice(-MAX_LOCAL_FEEDBACK_RECORDS)),
    );
  } catch {
    // Never block submission or UI if browser storage is disabled/full.
  }
}

export async function submitFeedbackToServer(params: {
  readonly submissionId: string;
  readonly answers: FeedbackAnswersV2;
  readonly context: FeedbackShiftContext;
  readonly endpoint?: string;
  readonly gameVersion?: string;
  readonly storage?: StorageLike | null;
  readonly fetchImpl?: FetchLike;
}): Promise<ClientSubmitResult> {
  const endpoint = params.endpoint?.trim() || DEFAULT_FEEDBACK_ENDPOINT;
  const gameVersion = params.gameVersion?.trim() || GAME_RELEASE_VERSION;
  const submissionId = params.submissionId.trim().toLowerCase();

  if (!isValidUuid(submissionId)) {
    return {
      ok: false,
      kind: 'validation',
      message: 'Invalid submission identifier.',
    };
  }

  const requestPayload: FeedbackSubmissionRequest = {
    id: submissionId,
    schemaVersion: FEEDBACK_SCHEMA_VERSION,
    gameVersion,
    answers: params.answers,
    context: params.context,
  };

  const preflight = validateFeedbackSubmission(requestPayload);
  if (!preflight.ok) {
    return {
      ok: false,
      kind: 'validation',
      message: preflight.error,
    };
  }

  const normalizedAnswers = preflight.value.answers;
  const normalizedContext: FeedbackShiftContext = {
    endingRoute: preflight.value.ending_route,
    verdictsCompleted: preflight.value.verdicts_completed,
    accuracyPercent: preflight.value.accuracy_percent,
    shiftDurationSeconds: preflight.value.shift_duration_seconds,
  };

  const nowIso = new Date().toISOString();
  upsertLocalFeedbackBackup(params.storage, {
    id: submissionId,
    schemaVersion: FEEDBACK_SCHEMA_VERSION,
    gameVersion: preflight.value.game_version,
    createdAtLocal: nowIso,
    deliveryStatus: 'pending',
    uploadedAt: null,
    answers: normalizedAnswers,
    context: normalizedContext,
  });

  const doFetch: FetchLike = params.fetchImpl ?? ((url, init) => fetch(url, init));

  let response: FetchLikeResponse;
  try {
    response = await doFetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        id: submissionId,
        schemaVersion: FEEDBACK_SCHEMA_VERSION,
        gameVersion: preflight.value.game_version,
        answers: normalizedAnswers,
        context: normalizedContext,
      }),
    });
  } catch {
    return {
      ok: false,
      kind: 'network',
      message:
        'Could not reach the feedback server (saved locally as unsent). Check your connection and retry, or press Cancel to return to the menu.',
    };
  }

  const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return {
      ok: false,
      kind: 'unavailable',
      message:
        'Feedback endpoint is unavailable in this local environment (saved locally as unsent). Run with Vercel serverless functions enabled, or press Cancel to return to the menu.',
    };
  }

  let body: Record<string, unknown> | null = null;
  try {
    const parsed = await response.json();
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    body = null;
  }

  if (response.ok && body?.ok === true && body.id === submissionId) {
    upsertLocalFeedbackBackup(params.storage, {
      id: submissionId,
      schemaVersion: FEEDBACK_SCHEMA_VERSION,
      gameVersion: preflight.value.game_version,
      createdAtLocal: nowIso,
      deliveryStatus: 'uploaded',
      uploadedAt: new Date().toISOString(),
      answers: normalizedAnswers,
      context: normalizedContext,
    });
    return {
      ok: true,
      id: submissionId,
      deduplicated: body.deduplicated === true,
    };
  }

  if (response.status === 429) {
    return {
      ok: false,
      kind: 'rate_limited',
      message:
        typeof body?.error === 'string'
          ? body.error
          : 'Too many submissions in a short period. Please wait a few minutes before retrying.',
    };
  }

  if (response.status === 409) {
    return {
      ok: false,
      kind: 'conflict',
      message: 'A conflicting submission already exists for this ID. Please press Cancel and reopen if needed.',
    };
  }

  if (response.status === 503 || response.status === 404) {
    return {
      ok: false,
      kind: 'unavailable',
      message:
        'Feedback service is currently unavailable or unconfigured (your response is saved locally as unsent). You may retry or press Cancel to return to the menu.',
    };
  }

  if (response.status === 400 || response.status === 413) {
    return {
      ok: false,
      kind: 'validation',
      message:
        typeof body?.error === 'string'
          ? body.error
          : 'Please check your responses and try submitting again.',
    };
  }

  return {
    ok: false,
    kind: 'network',
    message:
      'Could not deliver feedback right now (your answers are preserved). Please try again, or press Cancel to return to the menu.',
  };
}
