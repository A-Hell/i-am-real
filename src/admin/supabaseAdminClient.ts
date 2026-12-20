/// <reference types="vite/client" />

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { FeedbackDatabaseStoredRow } from '../feedback/schema';
import { normalizeStoredFeedbackRow, type NormalizedFeedbackEntry } from './analytics';

const POSTGREST_BATCH_SIZE = 1_000;
const MAX_PAGINATION_BATCHES = 50;

let cachedClient: SupabaseClient | null = null;

export interface AdminSupabaseConfigStatus {
  readonly configured: boolean;
  readonly reason?: string;
  readonly url?: string;
  readonly publishableKey?: string;
}

export function normalizeSupabaseProjectUrl(rawUrl: string | undefined): string {
  return (rawUrl?.trim() ?? '')
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

export function inspectAdminSupabaseConfig(
  rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined,
  rawKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined,
): AdminSupabaseConfigStatus {
  const url = normalizeSupabaseProjectUrl(rawUrl);
  const key = rawKey?.trim() ?? '';

  if (!url || !key) {
    return {
      configured: false,
      reason: 'VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are not configured yet.',
    };
  }

  if (
    url.includes('your-project-ref.supabase.co') ||
    key.includes('replace_with_your')
  ) {
    return {
      configured: false,
      reason: 'Placeholder Supabase values detected. Replace them in .env.local or Vercel Environment Variables.',
    };
  }

  if (key.startsWith('sb_secret_')) {
    return {
      configured: false,
      reason: 'Refusing to initialize browser client with a server secret key. Use VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  if (!url.startsWith('https://') && !url.startsWith('http://localhost') && !url.startsWith('http://127.0.0.1')) {
    return {
      configured: false,
      reason: 'VITE_SUPABASE_URL must be a valid HTTPS Supabase project URL.',
    };
  }

  return {
    configured: true,
    url,
    publishableKey: key,
  };
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;
  const status = inspectAdminSupabaseConfig();
  if (!status.configured || !status.url || !status.publishableKey) {
    return null;
  }

  cachedClient = createClient(status.url, status.publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'iar_admin_supabase_auth',
    },
  });

  return cachedClient;
}

export type AuthorizationCheckResult =
  | { readonly status: 'authorized' }
  | { readonly status: 'unauthorized' }
  | { readonly status: 'connection_error'; readonly message: string };

/**
 * Verifies against the RLS-protected `feedback_admin_users` allowlist whether
 * the signed-in Supabase Auth UID is authorized.
 * Note: Postgres RLS on `feedback_submissions` independently enforces the
 * exact same `feedback_admin_users` membership on every database read.
 */
export async function verifyAdminUidAllowlist(
  supabase: SupabaseClient,
  userId: string,
): Promise<AuthorizationCheckResult> {
  try {
    const { data, error } = await supabase
      .from('feedback_admin_users')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      if (error.code === '42501' || error.code === 'PGRST301') {
        return { status: 'unauthorized' };
      }
      return {
        status: 'connection_error',
        message: 'Could not verify administrator permissions. Check database migration and network connection.',
      };
    }

    if (data && (data as { user_id?: string }).user_id === userId) {
      return { status: 'authorized' };
    }

    return { status: 'unauthorized' };
  } catch {
    return {
      status: 'connection_error',
      message: 'Network error while verifying administrator session.',
    };
  }
}

export type FetchSubmissionsResult =
  | { readonly ok: true; readonly entries: NormalizedFeedbackEntry[] }
  | { readonly ok: false; readonly kind: 'unauthorized' | 'error'; readonly message: string };

/**
 * Fetches all rows from `feedback_submissions` in 1,000-row batches so overview
 * metrics, search, and CSV export cover the complete dataset rather than a
 * single PostgREST page.
 */
export async function fetchAllFeedbackSubmissions(
  supabase: SupabaseClient,
): Promise<FetchSubmissionsResult> {
  const seenIds = new Set<string>();
  const normalized: NormalizedFeedbackEntry[] = [];

  try {
    for (let batch = 0; batch < MAX_PAGINATION_BATCHES; batch += 1) {
      const from = batch * POSTGREST_BATCH_SIZE;
      const to = from + POSTGREST_BATCH_SIZE - 1;

      const { data, error } = await supabase
        .from('feedback_submissions')
        .select(
          'id, created_at, schema_version, game_version, answers, ending_route, verdicts_completed, accuracy_percent, shift_duration_seconds',
        )
        .order('created_at', { ascending: false })
        .order('id', { ascending: true })
        .range(from, to);

      if (error) {
        if (error.code === '42501' || error.code === 'PGRST301') {
          return {
            ok: false,
            kind: 'unauthorized',
            message: 'Access denied by database Row-Level Security.',
          };
        }
        return {
          ok: false,
          kind: 'error',
          message: 'Failed to load feedback submissions from Supabase.',
        };
      }

      const rows = (data ?? []) as FeedbackDatabaseStoredRow[];
      for (const row of rows) {
        if (!seenIds.has(row.id)) {
          seenIds.add(row.id);
          normalized.push(normalizeStoredFeedbackRow(row));
        }
      }

      if (rows.length < POSTGREST_BATCH_SIZE) {
        break;
      }
    }

    return { ok: true, entries: normalized };
  } catch {
    return {
      ok: false,
      kind: 'error',
      message: 'Network connection error while loading feedback submissions.',
    };
  }
}
