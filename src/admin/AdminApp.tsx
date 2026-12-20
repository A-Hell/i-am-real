import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  EXPERIENCE_RATING_FIELDS,
  GAMEPLAY_CHOICE_FIELDS,
  WRITTEN_FEEDBACK_FIELDS,
} from '../feedback/schema';
import { resolveDocumentSeal } from '../scene/assets';
import { loadUiFonts } from '../scene/startupAssets';
import {
  computeFeedbackOverview,
  DEFAULT_FEEDBACK_FILTERS,
  filterFeedbackEntries,
  filterWrittenFeedbackEntries,
  formatDurationSeconds,
  formatEndingRouteLabel,
  getChoiceOptionDisplayLabel,
  hasActiveFilters,
  isNonProductionGameVersion,
  paginateItems,
  serializeFeedbackEntriesToCsv,
  type FeedbackFilterCriteria,
  type NormalizedFeedbackEntry,
  type WrittenIssueFilter,
} from './analytics';
import {
  fetchAllFeedbackSubmissions,
  getSupabaseAdminClient,
  inspectAdminSupabaseConfig,
  verifyAdminUidAllowlist,
} from './supabaseAdminClient';
import '../styles/admin.css';

type AdminAuthState =
  | 'checking'
  | 'unconfigured'
  | 'unauthenticated'
  | 'unauthorized'
  | 'authorized'
  | 'connection_error';

type DashboardTab = 'overview' | 'individual' | 'issues';

const RESPONSES_PAGE_SIZE = 20;

function formatTimestamp(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  return new Date(ms).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function setBrowserPath(target: '/admin' | '/admin/login'): void {
  if (typeof window === 'undefined') return;
  if (window.location.pathname !== target) {
    window.history.replaceState(null, '', target);
  }
}

export default function AdminApp() {
  const configStatus = useMemo(() => inspectAdminSupabaseConfig(), []);
  const [authState, setAuthState] = useState<AdminAuthState>(() =>
    configStatus.configured ? 'checking' : 'unconfigured',
  );
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [authConnectionMessage, setAuthConnectionMessage] = useState<string | null>(null);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Protected feedback state — wiped immediately whenever authorization ends
  const [entries, setEntries] = useState<readonly NormalizedFeedbackEntry[]>([]);
  const [dataState, setDataState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [dataError, setDataError] = useState<string | null>(null);

  // Console UI controls
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [filters, setFilters] = useState<FeedbackFilterCriteria>(DEFAULT_FEEDBACK_FILTERS);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [issueMode, setIssueMode] = useState<WrittenIssueFilter>('issues_and_improvements');
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);

  const authRequestSeq = useRef(0);

  const wipeProtectedCache = useCallback(() => {
    setEntries([]);
    setDataState('idle');
    setDataError(null);
    setSelectedEntryId(null);
    setFilters(DEFAULT_FEEDBACK_FILTERS);
    setCurrentPage(1);
  }, []);

  useEffect(() => {
    void loadUiFonts();
    const prevTitle = document.title;
    document.title = 'HRA Feedback Console — I AM REAL!';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const loadProtectedSubmissions = useCallback(async () => {
    const supabase = getSupabaseAdminClient();
    if (!supabase) return;
    setDataState('loading');
    setDataError(null);

    const result = await fetchAllFeedbackSubmissions(supabase);
    if (!result.ok) {
      if (result.kind === 'unauthorized') {
        wipeProtectedCache();
        setAuthState('unauthorized');
        return;
      }
      setDataState('error');
      setDataError(result.message);
      return;
    }

    setEntries(result.entries);
    setDataState('loaded');
  }, [wipeProtectedCache]);

  const evaluateSession = useCallback(
    async (sessionUserId: string | null, sessionEmail: string | null) => {
      const seq = ++authRequestSeq.current;
      const supabase = getSupabaseAdminClient();
      if (!supabase) {
        wipeProtectedCache();
        setAuthState('unconfigured');
        return;
      }

      if (!sessionUserId) {
        wipeProtectedCache();
        setAdminEmail(null);
        setCurrentUserId(null);
        setAuthState('unauthenticated');
        setBrowserPath('/admin/login');
        return;
      }

      setCurrentUserId(sessionUserId);
      setAdminEmail(sessionEmail);

      const check = await verifyAdminUidAllowlist(supabase, sessionUserId);
      if (seq !== authRequestSeq.current) return;

      if (check.status === 'unauthorized') {
        wipeProtectedCache();
        setAuthState('unauthorized');
        return;
      }

      if (check.status === 'connection_error') {
        wipeProtectedCache();
        setAuthConnectionMessage(check.message);
        setAuthState('connection_error');
        return;
      }

      setAuthConnectionMessage(null);
      setAuthState('authorized');
      setBrowserPath('/admin');
      await loadProtectedSubmissions();
    },
    [loadProtectedSubmissions, wipeProtectedCache],
  );

  useEffect(() => {
    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      setAuthState('unconfigured');
      return;
    }

    let mounted = true;

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) {
        wipeProtectedCache();
        setAuthState('unauthenticated');
        setBrowserPath('/admin/login');
        return;
      }
      const user = data.session?.user ?? null;
      void evaluateSession(user?.id ?? null, user?.email ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT' || !session?.user) {
        wipeProtectedCache();
        setAdminEmail(null);
        setCurrentUserId(null);
        setAuthState('unauthenticated');
        setBrowserPath('/admin/login');
        return;
      }
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        void evaluateSession(session.user.id, session.user.email ?? null);
      }
    });

    const handlePopState = () => {
      const path = window.location.pathname;
      if (authState === 'authorized' && path === '/admin/login') {
        setBrowserPath('/admin');
      } else if (authState === 'unauthenticated' && path !== '/admin/login') {
        setBrowserPath('/admin/login');
      }
    };
    window.addEventListener('popstate', handlePopState);

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
      window.removeEventListener('popstate', handlePopState);
    };
  }, [authState, evaluateSession, wipeProtectedCache]);

  async function handleLoginSubmit(event: FormEvent) {
    event.preventDefault();
    if (loginBusy) return;
    const supabase = getSupabaseAdminClient();
    if (!supabase) return;

    const email = loginEmail.trim();
    if (!email || !loginPassword) {
      setLoginError('Enter both administrator email and password.');
      return;
    }

    setLoginBusy(true);
    setLoginError(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: loginPassword,
      });

      if (error || !data.session?.user) {
        setLoginError('Invalid credentials or sign-in unavailable.');
        setLoginBusy(false);
        return;
      }

      setLoginPassword('');
      setLoginBusy(false);
      await evaluateSession(data.session.user.id, data.session.user.email ?? null);
    } catch {
      setLoginError('Network error while contacting authentication service.');
      setLoginBusy(false);
    }
  }

  async function handleLogout() {
    wipeProtectedCache();
    setAdminEmail(null);
    setCurrentUserId(null);
    setAuthState('unauthenticated');
    setBrowserPath('/admin/login');
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Local session state is already cleared.
      }
    }
  }

  const distinctGameVersions = useMemo(() => {
    const set = new Set<string>();
    for (const e of entries) set.add(e.gameVersion);
    return Array.from(set).sort();
  }, [entries]);

  const hiddenDevPreviewCount = useMemo(
    () =>
      !filters.includeDevAndPreview && filters.gameVersion === 'all'
        ? entries.filter((e) => isNonProductionGameVersion(e.gameVersion)).length
        : 0,
    [entries, filters.gameVersion, filters.includeDevAndPreview],
  );

  const filteredEntries = useMemo(() => {
    const matching = filterFeedbackEntries(entries, filters);
    matching.sort((a, b) =>
      sortOrder === 'newest' ? b.createdAtMs - a.createdAtMs : a.createdAtMs - b.createdAtMs,
    );
    return matching;
  }, [entries, filters, sortOrder]);

  const overview = useMemo(() => computeFeedbackOverview(filteredEntries), [filteredEntries]);

  const writtenIssueEntries = useMemo(
    () => filterWrittenFeedbackEntries(filteredEntries, issueMode),
    [filteredEntries, issueMode],
  );

  const allIssuesAndImprovementsCount = useMemo(
    () => filterWrittenFeedbackEntries(filteredEntries, 'issues_and_improvements').length,
    [filteredEntries],
  );

  const paginatedResponses = useMemo(
    () => paginateItems(filteredEntries, currentPage, RESPONSES_PAGE_SIZE),
    [currentPage, filteredEntries],
  );

  const selectedEntry = useMemo(
    () => (selectedEntryId ? entries.find((e) => e.id === selectedEntryId) ?? null : null),
    [entries, selectedEntryId],
  );

  function updateFilter<K extends keyof FeedbackFilterCriteria>(
    key: K,
    value: FeedbackFilterCriteria[K],
  ) {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  }

  function resetAllFilters() {
    setFilters(DEFAULT_FEEDBACK_FILTERS);
    setCurrentPage(1);
  }

  function handleExportCsv() {
    if (authState !== 'authorized' || filteredEntries.length === 0) return;
    const csv = serializeFeedbackEntriesToCsv(filteredEntries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10);
    const scopeTag = hasActiveFilters(filters) ? 'filtered' : 'all';
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `i-am-real-feedback-${scopeTag}-${stamp}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const sealSrc = resolveDocumentSeal('hra');

  // ---------------------------------------------------------------------------
  // Non-authorized states (never render dashboard shell or cached rows)
  // ---------------------------------------------------------------------------
  if (authState === 'unconfigured') {
    return (
      <main className="hra-admin-root hra-admin-center-shell" aria-label="HRA Admin Configuration">
        <section className="hra-admin-auth-card">
          <div className="hra-admin-brand-row">
            <img className="hra-admin-seal" src={sealSrc} alt="" draggable={false} />
            <div>
              <p className="hra-admin-kicker">Human Recognition Authority</p>
              <h1 className="hra-admin-title">Feedback Console Setup</h1>
            </div>
          </div>
          <hr className="hra-admin-divider" />
          <p className="hra-admin-alert" role="status">
            {configStatus.reason}
          </p>
          <p className="hra-admin-muted-note" style={{ marginTop: 12 }}>
            Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in{' '}
            <code>.env.local</code> (for localhost) or Vercel Environment Variables, then reload this page.
          </p>
        </section>
      </main>
    );
  }

  if (authState === 'checking') {
    return (
      <main className="hra-admin-root hra-admin-center-shell" aria-busy="true">
        <section className="hra-admin-auth-card">
          <div className="hra-admin-brand-row">
            <img className="hra-admin-seal" src={sealSrc} alt="" draggable={false} />
            <div>
              <p className="hra-admin-kicker">Human Recognition Authority</p>
              <h1 className="hra-admin-title">Verifying Session…</h1>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (authState === 'unauthenticated') {
    return (
      <main className="hra-admin-root hra-admin-center-shell" aria-label="Administrator Sign In">
        <section className="hra-admin-auth-card">
          <div className="hra-admin-brand-row">
            <img className="hra-admin-seal" src={sealSrc} alt="" draggable={false} />
            <div>
              <p className="hra-admin-kicker">Human Recognition Authority</p>
              <h1 className="hra-admin-title">Debrief Console Sign In</h1>
            </div>
          </div>
          <hr className="hra-admin-divider" />
          <form className="hra-admin-auth-form" onSubmit={handleLoginSubmit}>
            <label className="hra-admin-field">
              <span>Administrator Email</span>
              <input
                className="hra-admin-input"
                type="email"
                autoComplete="username"
                required
                disabled={loginBusy}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </label>
            <label className="hra-admin-field">
              <span>Password</span>
              <input
                className="hra-admin-input"
                type="password"
                autoComplete="current-password"
                required
                disabled={loginBusy}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </label>
            {loginError && (
              <p className="hra-admin-alert" role="alert">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              className="hra-admin-btn hra-admin-btn-primary"
              disabled={loginBusy}
            >
              {loginBusy ? 'Signing In…' : 'Sign In'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  if (authState === 'unauthorized') {
    return (
      <main className="hra-admin-root hra-admin-center-shell" aria-label="Access Denied">
        <section className="hra-admin-auth-card">
          <div className="hra-admin-brand-row">
            <img className="hra-admin-seal" src={sealSrc} alt="" draggable={false} />
            <div>
              <p className="hra-admin-kicker">Human Recognition Authority</p>
              <h1 className="hra-admin-title">Access Denied</h1>
            </div>
          </div>
          <hr className="hra-admin-divider" />
          <p className="hra-admin-alert" role="alert">
            This authenticated account is not authorized to read playtest feedback records.
          </p>
          {currentUserId && (
            <>
              <p className="hra-admin-muted-note" style={{ marginTop: 12 }}>
                Signed-in Supabase Auth UID (must be enrolled in <code>public.feedback_admin_users</code>):
              </p>
              <div className="hra-admin-code-box">{currentUserId}</div>
            </>
          )}
          <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="hra-admin-btn" onClick={() => void handleLogout()}>
              Sign Out
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (authState === 'connection_error') {
    return (
      <main className="hra-admin-root hra-admin-center-shell" aria-label="Connection Error">
        <section className="hra-admin-auth-card">
          <div className="hra-admin-brand-row">
            <img className="hra-admin-seal" src={sealSrc} alt="" draggable={false} />
            <div>
              <p className="hra-admin-kicker">Human Recognition Authority</p>
              <h1 className="hra-admin-title">Verification Unavailable</h1>
            </div>
          </div>
          <hr className="hra-admin-divider" />
          <p className="hra-admin-alert" role="alert">
            {authConnectionMessage ?? 'Could not verify administrator permissions.'}
          </p>
          <div style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
            <button type="button" className="hra-admin-btn hra-admin-btn-ghost" onClick={() => void handleLogout()}>
              Sign Out
            </button>
            <button
              type="button"
              className="hra-admin-btn hra-admin-btn-primary"
              onClick={() => void evaluateSession(currentUserId, adminEmail)}
            >
              Retry
            </button>
          </div>
        </section>
      </main>
    );
  }

  // ---------------------------------------------------------------------------
  // Authorized HRA Administrative Console (/admin)
  // ---------------------------------------------------------------------------
  const filtersActive = hasActiveFilters(filters);

  return (
    <div className="hra-admin-root">
      <header className="hra-admin-topbar">
        <div className="hra-admin-brand-row">
          <img className="hra-admin-seal" src={sealSrc} alt="" draggable={false} />
          <div>
            <p className="hra-admin-kicker">Human Recognition Authority · Internal Console</p>
            <h1 className="hra-admin-title">Playtest Feedback &amp; Telemetry</h1>
          </div>
        </div>

        <div className="hra-admin-topbar-actions">
          {adminEmail && <span className="hra-admin-user-pill">{adminEmail}</span>}
          <button
            type="button"
            className="hra-admin-btn"
            onClick={() => void loadProtectedSubmissions()}
            disabled={dataState === 'loading'}
          >
            {dataState === 'loading' ? 'Refreshing…' : 'Refresh'}
          </button>
          <button
            type="button"
            className="hra-admin-btn hra-admin-btn-primary"
            onClick={handleExportCsv}
            disabled={filteredEntries.length === 0}
            title={
              filtersActive
                ? 'Export rows matching active filters (reset filters for full export)'
                : 'Export all recorded submissions to CSV'
            }
          >
            {filtersActive
              ? `Export Filtered CSV (${filteredEntries.length})`
              : `Export All CSV (${filteredEntries.length})`}
          </button>
          <button
            type="button"
            className="hra-admin-btn hra-admin-btn-ghost"
            onClick={() => void handleLogout()}
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="hra-admin-container">
        <nav className="hra-admin-tabs" role="tablist" aria-label="Dashboard sections">
          <button
            type="button"
            role="tab"
            className="hra-admin-tab"
            aria-selected={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            type="button"
            role="tab"
            className="hra-admin-tab"
            aria-selected={activeTab === 'individual'}
            onClick={() => setActiveTab('individual')}
          >
            Individual Responses ({filteredEntries.length})
          </button>
          <button
            type="button"
            role="tab"
            className="hra-admin-tab"
            aria-selected={activeTab === 'issues'}
            onClick={() => setActiveTab('issues')}
          >
            Issues &amp; Written ({allIssuesAndImprovementsCount})
          </button>
        </nav>

        {/* Shared Filter Toolbar */}
        <section className="hra-admin-toolbar" aria-label="Filter feedback">
          <label className="hra-admin-filter-item">
            <span>Game Version</span>
            <select
              className="hra-admin-select"
              value={filters.gameVersion}
              onChange={(e) => updateFilter('gameVersion', e.target.value)}
            >
              <option value="all">All versions</option>
              {distinctGameVersions.map((ver) => (
                <option key={ver} value={ver}>
                  {ver}
                </option>
              ))}
            </select>
          </label>

          <label className="hra-admin-filter-item">
            <span>Ending Route</span>
            <select
              className="hra-admin-select"
              value={filters.endingRoute}
              onChange={(e) =>
                updateFilter('endingRoute', e.target.value as FeedbackFilterCriteria['endingRoute'])
              }
            >
              <option value="all">All endings</option>
              <option value="normal_shift_complete">Normal Shift Complete</option>
              <option value="project_continuity">Hidden — Project Continuity</option>
              <option value="unknown">Other / Unknown</option>
            </select>
          </label>

          <label className="hra-admin-filter-item">
            <span>From Date (UTC)</span>
            <input
              className="hra-admin-input"
              type="date"
              value={filters.dateFrom}
              onChange={(e) => updateFilter('dateFrom', e.target.value)}
            />
          </label>

          <label className="hra-admin-filter-item">
            <span>To Date (UTC)</span>
            <input
              className="hra-admin-input"
              type="date"
              value={filters.dateTo}
              onChange={(e) => updateFilter('dateTo', e.target.value)}
            />
          </label>

          {activeTab !== 'overview' && (
            <>
              <label className="hra-admin-filter-item">
                <span>Overall Rating</span>
                <select
                  className="hra-admin-select"
                  value={filters.overallRating}
                  onChange={(e) =>
                    updateFilter(
                      'overallRating',
                      e.target.value as FeedbackFilterCriteria['overallRating'],
                    )
                  }
                >
                  <option value="all">All ratings</option>
                  <option value="5">5 / 5</option>
                  <option value="4">4 / 5</option>
                  <option value="3">3 / 5</option>
                  <option value="2">2 / 5</option>
                  <option value="1">1 / 5</option>
                  <option value="unanswered">Unanswered</option>
                </select>
              </label>

              <label className="hra-admin-filter-item hra-admin-filter-item-wide">
                <span>Search Written Feedback / ID</span>
                <input
                  className="hra-admin-input"
                  type="search"
                  placeholder="Search comments, bugs, or UUID..."
                  value={filters.searchQuery}
                  onChange={(e) => updateFilter('searchQuery', e.target.value)}
                />
              </label>
            </>
          )}

          {activeTab === 'individual' && (
            <label className="hra-admin-filter-item">
              <span>Sort Order</span>
              <select
                className="hra-admin-select"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
          )}

          <div className="hra-admin-toolbar-actions">
            <button
              type="button"
              className={`hra-admin-btn ${filters.includeDevAndPreview ? 'hra-admin-btn-primary' : ''}`}
              aria-pressed={filters.includeDevAndPreview}
              onClick={() => updateFilter('includeDevAndPreview', !filters.includeDevAndPreview)}
              title="By default, localhost (-dev) and preview (-preview) submissions are excluded from metrics"
            >
              {filters.includeDevAndPreview
                ? 'Showing Dev / Preview'
                : hiddenDevPreviewCount > 0
                  ? `Include Dev / Preview (${hiddenDevPreviewCount})`
                  : 'Production Only'}
            </button>
            <button
              type="button"
              className="hra-admin-btn hra-admin-btn-ghost"
              disabled={!filtersActive}
              onClick={resetAllFilters}
            >
              Reset Filters
            </button>
          </div>
        </section>

        {/* Data Loading / Error / Empty States */}
        {dataState === 'error' && (
          <div className="hra-admin-empty" role="alert">
            <p className="hra-admin-alert">{dataError ?? 'Failed to fetch submissions.'}</p>
            <button
              type="button"
              className="hra-admin-btn hra-admin-btn-primary"
              onClick={() => void loadProtectedSubmissions()}
            >
              Retry Load
            </button>
          </div>
        )}

        {dataState === 'loading' && entries.length === 0 && (
          <div className="hra-admin-empty" aria-busy="true">
            <p>Loading feedback submissions from Supabase…</p>
          </div>
        )}

        {dataState === 'loaded' && entries.length === 0 && (
          <div className="hra-admin-empty">
            <strong>No feedback submissions recorded yet</strong>
            <p className="hra-admin-muted-note">
              Completed playtest submissions sent to <code>/api/feedback</code> will appear here automatically.
            </p>
          </div>
        )}

        {dataState === 'loaded' && entries.length > 0 && filteredEntries.length === 0 && (
          <div className="hra-admin-empty">
            <strong>
              {hiddenDevPreviewCount > 0 && !filtersActive
                ? 'No production submissions yet'
                : 'No submissions match the current filters'}
            </strong>
            <p className="hra-admin-muted-note">
              {hiddenDevPreviewCount > 0
                ? `${hiddenDevPreviewCount} localhost/preview test ${hiddenDevPreviewCount === 1 ? 'submission is' : 'submissions are'} excluded from production metrics.`
                : `${entries.length} total ${entries.length === 1 ? 'submission exists' : 'submissions exist'} outside the active filter set.`}
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              {hiddenDevPreviewCount > 0 && (
                <button
                  type="button"
                  className="hra-admin-btn hra-admin-btn-primary"
                  onClick={() => updateFilter('includeDevAndPreview', true)}
                >
                  Include Dev / Preview ({hiddenDevPreviewCount})
                </button>
              )}
              {filtersActive && (
                <button type="button" className="hra-admin-btn" onClick={resetAllFilters}>
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {filteredEntries.length > 0 && activeTab === 'overview' && (
          <>
            <section className="hra-admin-kpi-grid" aria-label="Key metrics">
              <div className="hra-admin-kpi-card">
                <span className="hra-admin-kpi-label">Responses</span>
                <strong className="hra-admin-kpi-value">{overview.totalResponses}</strong>
                <span className="hra-admin-kpi-sub">
                  {filtersActive ? `Filtered from ${entries.length} total` : 'All recorded responses'}
                </span>
              </div>

              <div className="hra-admin-kpi-card">
                <span className="hra-admin-kpi-label">Avg Overall Experience</span>
                <strong className="hra-admin-kpi-value">
                  {overview.overallExperience.mean !== null
                    ? `${overview.overallExperience.mean.toFixed(2)} / 5`
                    : '—'}
                </strong>
                <span className="hra-admin-kpi-sub">
                  n = {overview.overallExperience.sampleSize} answered
                </span>
              </div>

              <div className="hra-admin-kpi-card">
                <span className="hra-admin-kpi-label">Avg Reported Accuracy</span>
                <strong className="hra-admin-kpi-value">
                  {overview.reportedAccuracy.mean !== null
                    ? `${overview.reportedAccuracy.mean.toFixed(1)}%`
                    : '—'}
                </strong>
                <span className="hra-admin-kpi-sub">
                  n = {overview.reportedAccuracy.sampleSize} with verdicts (self-reported)
                </span>
              </div>

              <div className="hra-admin-kpi-card">
                <span className="hra-admin-kpi-label">Avg Reported Shift Time</span>
                <strong className="hra-admin-kpi-value">
                  {overview.reportedShiftDuration.mean !== null
                    ? formatDurationSeconds(overview.reportedShiftDuration.mean)
                    : '—'}
                </strong>
                <span className="hra-admin-kpi-sub">
                  n = {overview.reportedShiftDuration.sampleSize} timed shifts
                </span>
              </div>

              <button
                type="button"
                className="hra-admin-kpi-card hra-admin-kpi-card-button"
                onClick={() => {
                  setIssueMode('bugs_only');
                  setActiveTab('issues');
                }}
              >
                <span className="hra-admin-kpi-label">Technical Issue Reports</span>
                <strong className="hra-admin-kpi-value">{overview.technicalIssueCount}</strong>
                <span className="hra-admin-kpi-sub">Nonempty bug notes · Click to review →</span>
              </button>
            </section>

            {/* Seven Experience Ratings */}
            <section className="hra-admin-panel" aria-label="Experience ratings">
              <header className="hra-admin-panel-header">
                <h2>Sheet 1 — Experience Ratings (1–5)</h2>
                <span className="hra-admin-panel-meta">Unanswered items excluded from averages</span>
              </header>
              <div className="hra-admin-bar-list">
                {overview.ratingBars.map((bar) => {
                  const pct = bar.mean !== null ? Math.max(0, Math.min(100, (bar.mean / 5) * 100)) : 0;
                  return (
                    <div className="hra-admin-bar-row" key={bar.key}>
                      <span className="hra-admin-bar-label">{bar.label}</span>
                      <div
                        className="hra-admin-bar-track"
                        role="img"
                        aria-label={
                          bar.mean !== null
                            ? `${bar.label}: ${bar.mean.toFixed(2)} out of 5 across ${bar.sampleSize} responses`
                            : `${bar.label}: no answered responses`
                        }
                      >
                        <div className="hra-admin-bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="hra-admin-bar-stat">
                        {bar.mean !== null ? (
                          <>
                            <strong>{bar.mean.toFixed(2)}</strong> / 5 (n={bar.sampleSize})
                          </>
                        ) : (
                          <span className="hra-admin-unanswered">No answers (n=0)</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Ending Route & Ending Satisfaction */}
            <div className="hra-admin-grid-2">
              <section className="hra-admin-panel" aria-label="Ending route distribution">
                <header className="hra-admin-panel-header">
                  <h2>Ending Route Distribution</h2>
                  <span className="hra-admin-panel-meta">n = {overview.totalResponses}</span>
                </header>
                <div className="hra-admin-bar-list">
                  {overview.endingDistribution.map((item) => (
                    <div className="hra-admin-bar-row" key={item.category}>
                      <span className="hra-admin-bar-label">{item.label}</span>
                      <div className="hra-admin-bar-track" aria-hidden="true">
                        <div
                          className="hra-admin-bar-fill"
                          style={{ width: `${item.percentOfTotal}%` }}
                        />
                      </div>
                      <span className="hra-admin-bar-stat">
                        <strong>{item.count}</strong> ({item.percentOfTotal}%)
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="hra-admin-panel" aria-label="Ending satisfaction">
                <header className="hra-admin-panel-header">
                  <h2>Ending Satisfaction</h2>
                  <span className="hra-admin-panel-meta">“Did not finish” excluded from mean</span>
                </header>
                <div className="hra-admin-stat-strip">
                  <span>
                    Mean Rating:{' '}
                    <strong>
                      {overview.endingSatisfaction.mean !== null
                        ? `${overview.endingSatisfaction.mean.toFixed(2)} / 5`
                        : '—'}
                    </strong>{' '}
                    (n={overview.endingSatisfaction.numericSampleSize})
                  </span>
                  <span>
                    Did not finish: <strong>{overview.endingSatisfaction.didNotFinishCount}</strong>
                  </span>
                  <span>
                    Unanswered: <strong>{overview.endingSatisfaction.unansweredCount}</strong>
                  </span>
                </div>
                <div className="hra-admin-bar-list">
                  {overview.endingSatisfaction.countsByOption.map((opt) => (
                    <div className="hra-admin-bar-row" key={opt.value}>
                      <span className="hra-admin-bar-label">
                        {opt.value === 'did_not_finish' ? 'Did not finish' : `Rated ${opt.label} / 5`}
                      </span>
                      <div className="hra-admin-bar-track" aria-hidden="true">
                        <div
                          className="hra-admin-bar-fill"
                          style={{ width: `${opt.percentOfAnswered}%` }}
                        />
                      </div>
                      <span className="hra-admin-bar-stat">
                        <strong>{opt.count}</strong> ({opt.percentOfAnswered}%)
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Four Gameplay & Narrative Choice Distributions */}
            <div className="hra-admin-grid-2">
              {overview.choiceDistributions.map((dist) => (
                <section className="hra-admin-panel" key={dist.key} aria-label={dist.question}>
                  <header className="hra-admin-panel-header">
                    <h2>{dist.question}</h2>
                    <span className="hra-admin-panel-meta">
                      n = {dist.answeredCount} ({dist.unansweredCount} blank)
                    </span>
                  </header>
                  <div className="hra-admin-bar-list">
                    {dist.options.map((opt) => (
                      <div className="hra-admin-bar-row" key={opt.value}>
                        <span className="hra-admin-bar-label">{opt.label}</span>
                        <div className="hra-admin-bar-track" aria-hidden="true">
                          <div
                            className="hra-admin-bar-fill"
                            style={{ width: `${opt.percentOfAnswered}%` }}
                          />
                        </div>
                        <span className="hra-admin-bar-stat">
                          <strong>{opt.count}</strong> ({opt.percentOfAnswered}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {/* Recent Submissions Table */}
            <section className="hra-admin-panel" aria-label="Recent submissions">
              <header className="hra-admin-panel-header">
                <h2>Recent Submissions</h2>
                <button
                  type="button"
                  className="hra-admin-btn hra-admin-btn-ghost"
                  onClick={() => setActiveTab('individual')}
                >
                  View All ({filteredEntries.length}) →
                </button>
              </header>
              <div className="hra-admin-table-wrap">
                <table className="hra-admin-table">
                  <thead>
                    <tr>
                      <th>Submitted</th>
                      <th>Overall</th>
                      <th>Ending</th>
                      <th>Verdicts</th>
                      <th>Accuracy</th>
                      <th>Duration</th>
                      <th>Version</th>
                      <th>Flags</th>
                      <th>Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.recentSubmissions.map((item) => (
                      <tr key={item.id}>
                        <td>{formatTimestamp(item.createdAt)}</td>
                        <td>
                          {item.answers.ratings.overall_experience !== null ? (
                            <strong>{item.answers.ratings.overall_experience} / 5</strong>
                          ) : (
                            <span className="hra-admin-unanswered">Unanswered</span>
                          )}
                        </td>
                        <td>{formatEndingRouteLabel(item.endingCategory)}</td>
                        <td>{item.verdictsCompleted}</td>
                        <td>
                          {item.accuracyPercent !== null ? (
                            `${item.accuracyPercent}%`
                          ) : (
                            <span className="hra-admin-unanswered">Unavailable</span>
                          )}
                        </td>
                        <td>{formatDurationSeconds(item.shiftDurationSeconds)}</td>
                        <td>
                          <span className="hra-admin-badge">{item.gameVersion}</span>
                        </td>
                        <td>
                          {item.hasTechnicalIssue ? (
                            <span className="hra-admin-badge hra-admin-badge-issue">Bug Note</span>
                          ) : (
                            <span className="hra-admin-unanswered">—</span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="hra-admin-btn"
                            onClick={() => setSelectedEntryId(item.id)}
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* TAB 2: INDIVIDUAL RESPONSES */}
        {filteredEntries.length > 0 && activeTab === 'individual' && (
          <section className="hra-admin-panel" aria-label="Paginated individual responses">
            <header className="hra-admin-panel-header">
              <h2>Individual Submissions</h2>
              <span className="hra-admin-panel-meta">
                Page {paginatedResponses.currentPage} of {paginatedResponses.totalPages} ·{' '}
                {paginatedResponses.totalItems} matching
              </span>
            </header>

            <div className="hra-admin-table-wrap">
              <table className="hra-admin-table">
                <thead>
                  <tr>
                    <th>Submitted</th>
                    <th>Overall</th>
                    <th>Ending</th>
                    <th>Verdicts</th>
                    <th>Accuracy</th>
                    <th>Duration</th>
                    <th>Version</th>
                    <th>Written</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedResponses.items.map((item) => {
                    const writtenCount = [
                      item.hasStandoutNote,
                      item.hasImprovementNote,
                      item.hasTechnicalIssue,
                    ].filter(Boolean).length;
                    return (
                      <tr key={item.id}>
                        <td>{formatTimestamp(item.createdAt)}</td>
                        <td>
                          {item.answers.ratings.overall_experience !== null ? (
                            <strong>{item.answers.ratings.overall_experience} / 5</strong>
                          ) : (
                            <span className="hra-admin-unanswered">Unanswered</span>
                          )}
                        </td>
                        <td>{formatEndingRouteLabel(item.endingCategory)}</td>
                        <td>{item.verdictsCompleted}</td>
                        <td>
                          {item.accuracyPercent !== null ? (
                            `${item.accuracyPercent}%`
                          ) : (
                            <span className="hra-admin-unanswered">Unavailable</span>
                          )}
                        </td>
                        <td>{formatDurationSeconds(item.shiftDurationSeconds)}</td>
                        <td>
                          <span className="hra-admin-badge">{item.gameVersion}</span>
                        </td>
                        <td>
                          {item.hasTechnicalIssue ? (
                            <span className="hra-admin-badge hra-admin-badge-issue">
                              Bug ({writtenCount})
                            </span>
                          ) : writtenCount > 0 ? (
                            <span className="hra-admin-badge hra-admin-badge-gold">
                              {writtenCount} {writtenCount === 1 ? 'note' : 'notes'}
                            </span>
                          ) : (
                            <span className="hra-admin-unanswered">None</span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="hra-admin-btn"
                            onClick={() => setSelectedEntryId(item.id)}
                          >
                            Open Entry
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="hra-admin-pagination">
              <span>
                Showing {(paginatedResponses.currentPage - 1) * RESPONSES_PAGE_SIZE + 1}–
                {Math.min(
                  paginatedResponses.currentPage * RESPONSES_PAGE_SIZE,
                  paginatedResponses.totalItems,
                )}{' '}
                of {paginatedResponses.totalItems}
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="hra-admin-btn"
                  disabled={paginatedResponses.currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  className="hra-admin-btn"
                  disabled={paginatedResponses.currentPage >= paginatedResponses.totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(paginatedResponses.totalPages, p + 1))
                  }
                >
                  Next →
                </button>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: ISSUES & WRITTEN FEEDBACK */}
        {filteredEntries.length > 0 && activeTab === 'issues' && (
          <section className="hra-admin-panel" aria-label="Technical issues and written feedback">
            <header className="hra-admin-panel-header">
              <h2>Issues &amp; Written Responses</h2>
              <span className="hra-admin-panel-meta">
                {writtenIssueEntries.length} matching entries (verbatim escaped text)
              </span>
            </header>

            <div className="hra-admin-subpills" role="group" aria-label="Written category filter">
              {(
                [
                  ['issues_and_improvements', 'Issues & Improvements'],
                  ['bugs_only', 'Bugs & Technical Issues Only'],
                  ['improvements_only', 'Improvements Only'],
                  ['standout_only', 'What Stood Out Most'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  className={`hra-admin-btn ${issueMode === mode ? 'hra-admin-btn-primary' : ''}`}
                  onClick={() => setIssueMode(mode)}
                >
                  {label}
                </button>
              ))}
            </div>

            {writtenIssueEntries.length === 0 ? (
              <div className="hra-admin-empty">
                <p className="hra-admin-muted-note">
                  No nonempty written responses in this category for the current filters.
                </p>
              </div>
            ) : (
              <div className="hra-admin-written-list">
                {writtenIssueEntries.map((item) => (
                  <article className="hra-admin-written-card" key={item.id}>
                    <div className="hra-admin-written-meta">
                      <span>
                        <strong>{formatTimestamp(item.createdAt)}</strong> · Version{' '}
                        <code>{item.gameVersion}</code> · {formatEndingRouteLabel(item.endingCategory)} ·{' '}
                        Overall:{' '}
                        {item.answers.ratings.overall_experience !== null
                          ? `${item.answers.ratings.overall_experience}/5`
                          : 'Unanswered'}
                      </span>
                      <button
                        type="button"
                        className="hra-admin-btn"
                        onClick={() => setSelectedEntryId(item.id)}
                      >
                        Full Submission →
                      </button>
                    </div>

                    {item.answers.written.bugs_or_technical && (
                      <div className="hra-admin-written-block">
                        <h3>Did you encounter any bugs or technical issues?</h3>
                        <p>{item.answers.written.bugs_or_technical}</p>
                      </div>
                    )}

                    {item.answers.written.change_or_improve && (
                      <div className="hra-admin-written-block">
                        <h3>What would you change or improve?</h3>
                        <p>{item.answers.written.change_or_improve}</p>
                      </div>
                    )}

                    {(issueMode === 'standout_only' ||
                      (!item.answers.written.bugs_or_technical &&
                        !item.answers.written.change_or_improve)) &&
                      item.answers.written.stood_out_most && (
                        <div className="hra-admin-written-block">
                          <h3>What stood out to you the most?</h3>
                          <p>{item.answers.written.stood_out_most}</p>
                        </div>
                      )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Single Submission Full Detail Modal */}
      {selectedEntry && (
        <div
          className="hra-admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Submission detail"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedEntryId(null);
          }}
        >
          <div className="hra-admin-modal">
            <header className="hra-admin-modal-header">
              <div>
                <p className="hra-admin-kicker">
                  Submission {selectedEntry.id} · Schema v{selectedEntry.schemaVersion}
                </p>
                <h2>Submitted {formatTimestamp(selectedEntry.createdAt)}</h2>
              </div>
              <button
                type="button"
                className="hra-admin-btn"
                autoFocus
                onClick={() => setSelectedEntryId(null)}
              >
                Close
              </button>
            </header>

            <div className="hra-admin-modal-body">
              <section className="hra-admin-detail-section">
                <h3>Shift Context (Self-Reported)</h3>
                <dl className="hra-admin-kv-grid">
                  <div className="hra-admin-kv-row">
                    <dt>Game Version</dt>
                    <dd>{selectedEntry.gameVersion}</dd>
                  </div>
                  <div className="hra-admin-kv-row">
                    <dt>Ending Route</dt>
                    <dd>{formatEndingRouteLabel(selectedEntry.endingCategory)}</dd>
                  </div>
                  <div className="hra-admin-kv-row">
                    <dt>Verdicts Completed</dt>
                    <dd>{selectedEntry.verdictsCompleted}</dd>
                  </div>
                  <div className="hra-admin-kv-row">
                    <dt>Accuracy</dt>
                    <dd>
                      {selectedEntry.accuracyPercent !== null ? (
                        `${selectedEntry.accuracyPercent}%`
                      ) : (
                        <span className="hra-admin-unanswered">Unavailable</span>
                      )}
                    </dd>
                  </div>
                  <div className="hra-admin-kv-row">
                    <dt>Shift Duration</dt>
                    <dd>{formatDurationSeconds(selectedEntry.shiftDurationSeconds)}</dd>
                  </div>
                </dl>
              </section>

              <section className="hra-admin-detail-section">
                <h3>Sheet 1 — Experience Ratings (1–5)</h3>
                <dl className="hra-admin-kv-grid">
                  {EXPERIENCE_RATING_FIELDS.map((field) => {
                    const val = selectedEntry.answers.ratings[field.key];
                    return (
                      <div className="hra-admin-kv-row" key={field.key}>
                        <dt>{field.label}</dt>
                        <dd>
                          {val !== null ? (
                            `${val} / 5`
                          ) : (
                            <span className="hra-admin-unanswered">Unanswered</span>
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </section>

              <section className="hra-admin-detail-section">
                <h3>Sheet 2 — Gameplay and Narrative</h3>
                <dl style={{ display: 'grid', gap: 4, margin: 0 }}>
                  {GAMEPLAY_CHOICE_FIELDS.map((field) => {
                    const rawVal = selectedEntry.answers.choices[field.key];
                    return (
                      <div className="hra-admin-kv-row" key={field.key}>
                        <dt>{field.question}</dt>
                        <dd>
                          {rawVal !== null ? (
                            getChoiceOptionDisplayLabel(field.key, rawVal)
                          ) : (
                            <span className="hra-admin-unanswered">Unanswered</span>
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </section>

              <section className="hra-admin-detail-section">
                <h3>Sheet 3 — Written Feedback</h3>
                <div style={{ display: 'grid', gap: 12 }}>
                  {WRITTEN_FEEDBACK_FIELDS.map((field) => {
                    const text = selectedEntry.answers.written[field.key];
                    return (
                      <div className="hra-admin-written-block" key={field.key}>
                        <h3>{field.label}</h3>
                        {text !== null ? (
                          <p>{text}</p>
                        ) : (
                          <p className="hra-admin-unanswered">Unanswered</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {selectedEntry.legacyFields.length > 0 && (
                <section className="hra-admin-detail-section">
                  <h3>Preserved Legacy Schema v1 Answers</h3>
                  <dl style={{ display: 'grid', gap: 4, margin: 0 }}>
                    {selectedEntry.legacyFields.map((lf) => (
                      <div className="hra-admin-kv-row" key={lf.key}>
                        <dt>{lf.label}</dt>
                        <dd>{String(lf.value)}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
