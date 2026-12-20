import {
  areStoredRowsEquivalent,
  MAX_FEEDBACK_BODY_BYTES,
  validateFeedbackSubmission,
  type FeedbackDatabaseInsertRow,
  type FeedbackDatabaseStoredRow,
} from './schema';

export interface RateLimitDecision {
  readonly allowed: boolean;
  readonly reason: string | null;
  readonly retryAfterSeconds: number;
}

export type InsertSubmissionOutcome =
  | { readonly kind: 'inserted' }
  | { readonly kind: 'conflict'; readonly existing: FeedbackDatabaseStoredRow | null }
  | { readonly kind: 'error'; readonly code?: string };

export interface FeedbackPersistenceStore {
  checkRateLimit(sourceBucket: string): Promise<RateLimitDecision | { error: true; code?: string }>;
  insertOrFetchConflict(row: FeedbackDatabaseInsertRow): Promise<InsertSubmissionOutcome>;
}

export interface FeedbackHttpRequestInput {
  readonly method: string | undefined;
  readonly contentType: string | undefined;
  readonly rawBodyBytes: number;
  readonly rawBodyText: string;
  readonly clientIp: string | null;
}

export interface FeedbackHttpResponse {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: Readonly<Record<string, unknown>>;
}

export interface FeedbackServerEnv {
  readonly supabaseUrl?: string;
  readonly supabaseSecretKey?: string;
  readonly rateLimitSalt?: string;
  readonly vercelEnv?: string;
  readonly configuredGameVersion?: string;
  readonly nowUtcDate?: string;
}

const DEFAULT_HEADERS: Readonly<Record<string, string>> = {
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
};

/**
 * Derives a rotating daily truncated HMAC-SHA256 bucket key from the request's
 * transient IP address. Never reversible, never logged, and never stored on
 * `feedback_submissions`.
 */
export async function computeEphemeralSourceBucket(
  clientIp: string | null,
  secretSalt: string,
  utcDateYYYYMMDD: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(`iar-ph10-rl:${utcDateYYYYMMDD}:${secretSalt}`);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const normalizedIp = (clientIp?.trim() || 'unknown').slice(0, 128);
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(normalizedIp));
  const bytes = new Uint8Array(signature);
  let hex = '';
  for (let i = 0; i < 16; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function extractFirstForwardedIp(
  forwardedFor: string | readonly string[] | undefined,
  remoteAddress?: string | null,
): string | null {
  const headerValue = Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor;
  if (typeof headerValue === 'string' && headerValue.trim().length > 0) {
    const firstHop = headerValue.split(',')[0]?.trim();
    if (firstHop) return firstHop;
  }
  return remoteAddress?.trim() || null;
}

export function normalizeServerSupabaseUrl(rawUrl: string | undefined): string {
  return (rawUrl?.trim() ?? '')
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

export function isServerSupabaseConfigured(env: FeedbackServerEnv): boolean {
  const url = normalizeServerSupabaseUrl(env.supabaseUrl);
  const key = env.supabaseSecretKey?.trim();
  if (!url || !key) return false;
  if (!url.startsWith('https://') && !url.startsWith('http://127.0.0.1') && !url.startsWith('http://localhost')) {
    return false;
  }
  // Guard against accidentally placing a browser publishable key in SUPABASE_SECRET_KEY.
  if (key.startsWith('sb_publishable_')) return false;
  return true;
}

export async function processFeedbackHttpRequest(
  req: FeedbackHttpRequestInput,
  env: FeedbackServerEnv,
  createStore: () => FeedbackPersistenceStore,
): Promise<FeedbackHttpResponse> {
  if (req.method !== 'POST') {
    return {
      status: 405,
      headers: { ...DEFAULT_HEADERS, Allow: 'POST' },
      body: { ok: false, code: 'method_not_allowed', error: 'Only POST is supported.' },
    };
  }

  const contentType = (req.contentType ?? '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return {
      status: 415,
      headers: DEFAULT_HEADERS,
      body: {
        ok: false,
        code: 'unsupported_media_type',
        error: 'Content-Type must be application/json.',
      },
    };
  }

  if (req.rawBodyBytes > MAX_FEEDBACK_BODY_BYTES) {
    return {
      status: 413,
      headers: DEFAULT_HEADERS,
      body: {
        ok: false,
        code: 'payload_too_large',
        error: `Request body exceeds ${MAX_FEEDBACK_BODY_BYTES} bytes.`,
      },
    };
  }

  if (!req.rawBodyText.trim()) {
    return {
      status: 400,
      headers: DEFAULT_HEADERS,
      body: { ok: false, code: 'empty_body', error: 'Request body cannot be empty.' },
    };
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(req.rawBodyText);
  } catch {
    return {
      status: 400,
      headers: DEFAULT_HEADERS,
      body: { ok: false, code: 'invalid_json', error: 'Malformed JSON body.' },
    };
  }

  const validation = validateFeedbackSubmission(parsedBody, {
    vercelEnv: env.vercelEnv,
    configuredGameVersion: env.configuredGameVersion,
  });

  if (!validation.ok) {
    return {
      status: 400,
      headers: DEFAULT_HEADERS,
      body: { ok: false, code: 'invalid_payload', error: validation.error },
    };
  }

  if (!isServerSupabaseConfigured(env)) {
    return {
      status: 503,
      headers: DEFAULT_HEADERS,
      body: {
        ok: false,
        code: 'service_unavailable',
        error: 'Feedback storage is not configured in this environment.',
      },
    };
  }

  const store = createStore();
  const utcDate = env.nowUtcDate ?? new Date().toISOString().slice(0, 10);
  const salt = env.rateLimitSalt?.trim() || env.supabaseSecretKey!.trim();
  const sourceBucket = await computeEphemeralSourceBucket(req.clientIp, salt, utcDate);

  const rlResult = await store.checkRateLimit(sourceBucket);
  if ('error' in rlResult) {
    return {
      status: 503,
      headers: DEFAULT_HEADERS,
      body: {
        ok: false,
        code: 'service_unavailable',
        error: 'Feedback service is temporarily unavailable. Please retry.',
      },
    };
  }

  if (!rlResult.allowed) {
    const retryAfter = Math.max(30, rlResult.retryAfterSeconds || 300);
    return {
      status: 429,
      headers: { ...DEFAULT_HEADERS, 'Retry-After': String(retryAfter) },
      body: {
        ok: false,
        code: 'rate_limited',
        error: 'Too many submissions in a short period. Please wait a few minutes and try again.',
      },
    };
  }

  const normalizedRow = validation.value;
  const insertResult = await store.insertOrFetchConflict(normalizedRow);

  if (insertResult.kind === 'inserted') {
    return {
      status: 201,
      headers: DEFAULT_HEADERS,
      body: { ok: true, id: normalizedRow.id, deduplicated: false },
    };
  }

  if (insertResult.kind === 'conflict') {
    if (insertResult.existing && areStoredRowsEquivalent(insertResult.existing, normalizedRow)) {
      return {
        status: 200,
        headers: DEFAULT_HEADERS,
        body: { ok: true, id: normalizedRow.id, deduplicated: true },
      };
    }
    return {
      status: 409,
      headers: DEFAULT_HEADERS,
      body: {
        ok: false,
        code: 'conflicting_id',
        error: 'A different submission already exists for this submission ID.',
      },
    };
  }

  return {
    status: 500,
    headers: DEFAULT_HEADERS,
    body: {
      ok: false,
      code: 'persistence_failed',
      error: 'Could not save feedback right now. Please retry.',
    },
  };
}
