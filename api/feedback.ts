import { createClient } from '@supabase/supabase-js';
import { MAX_FEEDBACK_BODY_BYTES, type FeedbackDatabaseStoredRow } from '../src/feedback/schema';
import {
  extractFirstForwardedIp,
  normalizeServerSupabaseUrl,
  processFeedbackHttpRequest,
  type FeedbackPersistenceStore,
  type FeedbackServerEnv,
  type InsertSubmissionOutcome,
  type RateLimitDecision,
} from '../src/feedback/serverCore';

interface MinimalNodeRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string | null };
  [Symbol.asyncIterator]?: () => AsyncIterator<Uint8Array | string>;
}

interface MinimalNodeResponse {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(chunk?: string): void;
}

declare const process: {
  env: Record<string, string | undefined>;
};

async function readBoundedBody(
  req: MinimalNodeRequest,
  maxBytes: number,
): Promise<{ rawBodyText: string; rawBodyBytes: number }> {
  const encoder = new TextEncoder();

  // If Vercel's runtime helper pre-parsed or pre-buffered `req.body`, serialize/inspect safely.
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      const bytes = encoder.encode(req.body).byteLength;
      return { rawBodyText: bytes > maxBytes ? '' : req.body, rawBodyBytes: bytes };
    }
    if (req.body instanceof Uint8Array) {
      const bytes = req.body.byteLength;
      const text = bytes > maxBytes ? '' : new TextDecoder().decode(req.body);
      return { rawBodyText: text, rawBodyBytes: bytes };
    }
    if (typeof req.body === 'object') {
      const serialized = JSON.stringify(req.body);
      const bytes = encoder.encode(serialized).byteLength;
      return { rawBodyText: bytes > maxBytes ? '' : serialized, rawBodyBytes: bytes };
    }
  }

  if (typeof req[Symbol.asyncIterator] !== 'function') {
    return { rawBodyText: '', rawBodyBytes: 0 };
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  for await (const chunk of req as AsyncIterable<Uint8Array | string>) {
    const buf = typeof chunk === 'string' ? encoder.encode(chunk) : chunk;
    totalBytes += buf.byteLength;
    if (totalBytes > maxBytes) {
      return { rawBodyText: '', rawBodyBytes: totalBytes };
    }
    chunks.push(buf);
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const part of chunks) {
    merged.set(part, offset);
    offset += part.byteLength;
  }

  return {
    rawBodyText: new TextDecoder().decode(merged),
    rawBodyBytes: totalBytes,
  };
}

function createSupabaseFeedbackStore(supabaseUrl: string, supabaseSecretKey: string): FeedbackPersistenceStore {
  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return {
    async checkRateLimit(sourceBucket: string): Promise<RateLimitDecision | { error: true; code?: string }> {
      const { data, error } = await supabase.rpc('check_feedback_rate_limit', {
        p_source_bucket: sourceBucket,
        p_source_window_seconds: 900,
        p_source_max_hits: 5,
        p_global_window_seconds: 300,
        p_global_max_hits: 60,
      });

      if (error || !data || typeof data !== 'object') {
        console.error('[api/feedback] rate-limit RPC failed:', error?.code ?? 'unknown');
        return { error: true, code: error?.code };
      }

      const payload = data as Record<string, unknown>;
      return {
        allowed: payload.allowed === true,
        reason: typeof payload.reason === 'string' ? payload.reason : null,
        retryAfterSeconds:
          typeof payload.retry_after_seconds === 'number' ? payload.retry_after_seconds : 300,
      };
    },

    async insertOrFetchConflict(row): Promise<InsertSubmissionOutcome> {
      const { error: insertError } = await supabase.from('feedback_submissions').insert(row);

      if (!insertError) {
        return { kind: 'inserted' };
      }

      // PostgreSQL unique_violation (23505) on `id`: verify whether this is a legitimate identical retry.
      if (insertError.code === '23505') {
        const { data: existing, error: fetchError } = await supabase
          .from('feedback_submissions')
          .select(
            'id, created_at, schema_version, game_version, answers, ending_route, verdicts_completed, accuracy_percent, shift_duration_seconds',
          )
          .eq('id', row.id)
          .maybeSingle();

        if (fetchError) {
          console.error('[api/feedback] conflict lookup failed:', fetchError.code ?? 'unknown');
          return { kind: 'error', code: fetchError.code };
        }

        return {
          kind: 'conflict',
          existing: (existing as FeedbackDatabaseStoredRow | null) ?? null,
        };
      }

      console.error('[api/feedback] insert failed:', insertError.code ?? 'unknown');
      return { kind: 'error', code: insertError.code };
    },
  };
}

export default async function handler(req: MinimalNodeRequest, res: MinimalNodeResponse): Promise<void> {
  const env: FeedbackServerEnv = {
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseSecretKey: process.env.SUPABASE_SECRET_KEY,
    rateLimitSalt: process.env.FEEDBACK_RATE_LIMIT_SALT,
    vercelEnv: process.env.VERCEL_ENV,
    configuredGameVersion: process.env.GAME_VERSION || process.env.VITE_GAME_VERSION,
  };

  const contentTypeHeader = req.headers['content-type'];
  const contentType = Array.isArray(contentTypeHeader) ? contentTypeHeader[0] : contentTypeHeader;

  let rawBodyText = '';
  let rawBodyBytes = 0;

  if (req.method === 'POST') {
    const contentLengthHeader = req.headers['content-length'];
    const rawContentLength = Array.isArray(contentLengthHeader)
      ? contentLengthHeader[0]
      : contentLengthHeader;
    const declaredLength = rawContentLength ? Number(rawContentLength) : 0;

    if (Number.isFinite(declaredLength) && declaredLength > MAX_FEEDBACK_BODY_BYTES) {
      rawBodyBytes = declaredLength;
    } else {
      const readResult = await readBoundedBody(req, MAX_FEEDBACK_BODY_BYTES);
      rawBodyText = readResult.rawBodyText;
      rawBodyBytes = readResult.rawBodyBytes;
    }
  }

  const clientIp = extractFirstForwardedIp(
    req.headers['x-forwarded-for'],
    req.socket?.remoteAddress ?? null,
  );

  const response = await processFeedbackHttpRequest(
    {
      method: req.method,
      contentType,
      rawBodyBytes,
      rawBodyText,
      clientIp,
    },
    env,
    () =>
      createSupabaseFeedbackStore(
        normalizeServerSupabaseUrl(env.supabaseUrl),
        env.supabaseSecretKey!.trim(),
      ),
  );

  res.statusCode = response.status;
  for (const [headerName, headerValue] of Object.entries(response.headers)) {
    res.setHeader(headerName, headerValue);
  }
  res.end(JSON.stringify(response.body));
}
