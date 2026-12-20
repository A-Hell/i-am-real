import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { InterrogationScene } from './components/InterrogationScene';
import { DepartureFixture } from './components/DepartureFixture';
import { ExpressionFixture } from './components/ExpressionFixture';
import { StandaloneCredits } from './components/EndingSequence';
import { MainMenu } from './components/MainMenu';
import { LoadingScreen } from './components/LoadingScreen';
import { loadUiFonts, warmUpcomingSubject } from './scene/startupAssets';
import { OpeningBroadcast } from './components/OpeningBroadcast';
import { EndingSequence } from './components/EndingSequence';
import type { FeedbackContextMeta } from './components/FeedbackForm';
import { ScreeningRoom } from './components/ScreeningRoom';
import { assetUrl, decodeSprite, endingTitlePath, resolveDoor, resolveEnvironment, resolveHayesDeskSlam } from './scene/assets';
import { preloadEndingAudio } from './scene/endingAudio';
import { stopRoomAmbience, unlockAudio } from './scene/audio';
import { preloadRecordedAudio } from './scene/recordedAudio';
import { getVisualFixture } from './scene/visualFixtures';
import { preloadMenuArtwork } from './scene/menuAssets';
import { clearSavedShift, continueSavedShift, hasSavedShift, persistShiftProgress } from './scene/shiftSave';
import { syncShiftTimer } from './scene/shiftTimer';
import { gameStore, resetStoreForNewShift } from './store/gameStore';

const DevPanel = import.meta.env.DEV ? lazy(() => import('./components/DevPanel')) : null;
const AdminApp = lazy(() => import('./admin/AdminApp'));

export default function App() {
  const isAdminRoute = typeof window !== 'undefined' &&
    (window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/'));
  const search = !isAdminRoute && import.meta.env.DEV ? new URLSearchParams(window.location.search) : null;
  const view = search?.get('view');
  useEffect(() => { if (view) void loadUiFonts(); }, [view]);
  if (isAdminRoute) {
    return (
      <Suspense fallback={null}>
        <AdminApp />
      </Suspense>
    );
  }
  if (search?.get('view') === 'departure') return <DepartureFixture />;
  if (search?.get('view') === 'expressions') return <ExpressionFixture />;
  if (search?.get('view') === 'game') return <GameEntry startInRoom />;
  if (search?.get('view') === 'menu') return <GameEntry skipBroadcast />;
  const fixture = search ? getVisualFixture(search) : null;
  return fixture ? (
    <main className="scene-viewport"><InterrogationScene {...fixture} /></main>
  ) : <GameEntry />;
}

function GameEntry({ startInRoom = false, skipBroadcast = false }: { startInRoom?: boolean; skipBroadcast?: boolean }) {
  const [entry, setEntry] = useState<'loading' | 'broadcast' | 'menu' | 'credits' | 'blackout' | 'game'>(
    startInRoom ? 'game' : skipBroadcast ? 'menu' : 'loading',
  );
  const [introHandoff, setIntroHandoff] = useState<{ allowAudio: boolean } | null>(null);
  const [userUnlockedAudio, setUserUnlockedAudio] = useState(false);
  const [savedShiftAvailable, setSavedShiftAvailable] = useState(() => hasSavedShift());
  const [pendingFeedbackMeta, setPendingFeedbackMeta] = useState<FeedbackContextMeta | null>(null);
  const game = useRef<HTMLDivElement | null>(null);
  useEffect(() => { if (skipBroadcast) void preloadMenuArtwork(); }, [skipBroadcast]);
  useEffect(() => {
    if (entry === 'menu') setSavedShiftAvailable(hasSavedShift());
  }, [entry]);
  const finishLoading = useCallback(() => {
    setUserUnlockedAudio(true);
    setEntry('broadcast');
  }, []);
  const warmRoom = useCallback(() => {
    setIntroHandoff(null);
    preloadEndingAudio();
    const layers = [...resolveEnvironment('room'), ...resolveDoor('closed'),
      ...resolveEnvironment('chair'), ...resolveEnvironment('desk')];
    void Promise.allSettled(layers.map(decodeSprite));
  }, []);
  const handleBeginNewShift = useCallback(() => {
    clearSavedShift();
    setSavedShiftAvailable(false);
    resetStoreForNewShift(gameStore);
    warmRoom();
  }, [warmRoom]);
  const handleContinueShift = useCallback(() => {
    if (!continueSavedShift(gameStore)) {
      handleBeginNewShift();
      return;
    }
    warmRoom();
    warmUpcomingSubject(gameStore.getView().caseIndex);
  }, [handleBeginNewShift, warmRoom]);
  const revealRoom = useCallback(() => setEntry('blackout'), []);
  const finishBroadcast = useCallback((allowAudio: boolean) => {
    setIntroHandoff({ allowAudio });
    setEntry('menu');
  }, []);
  const finishOpening = useCallback(() => {
    unlockAudio();
    setEntry('game');
  }, []);
  const returnToMenu = useCallback((feedbackMeta?: FeedbackContextMeta) => {
    if (gameStore.getView().phase !== 'shift_complete') return;
    if (gameStore.dispatch({ type: 'restart_session' }).accepted) {
      setPendingFeedbackMeta(feedbackMeta ?? null);
      setEntry('menu');
    }
  }, []);

  useEffect(() => {
    if (entry === 'broadcast' || entry === 'menu' || entry === 'game') preloadRecordedAudio();
    if (entry === 'game') game.current?.querySelector<HTMLButtonElement>('[aria-label="Call subject"]')?.focus({ preventScroll: true });
  }, [entry]);

  return (
    <>
      {entry === 'loading' && <LoadingScreen onDone={finishLoading} />}
      {entry === 'broadcast' && <OpeningBroadcast onDone={finishBroadcast} />}
      {entry === 'credits' && <StandaloneCredits onDone={() => setEntry('menu')} />}
      {(entry === 'blackout' || entry === 'game') && (
        <div ref={element => {
          game.current = element;
          if (element) element.inert = entry !== 'game';
        }}>
          <GameScreen developerControls={entry === 'game'} onReturn={returnToMenu} />
        </div>
      )}
      {(entry === 'menu' || entry === 'blackout') && (
        <MainMenu
          hasSavedShift={savedShiftAvailable}
          feedbackPromptMeta={pendingFeedbackMeta}
          onDismissFeedback={() => setPendingFeedbackMeta(null)}
          onContinue={handleContinueShift}
          onBegin={handleBeginNewShift}
          onCut={revealRoom}
          onComplete={finishOpening}
          startAudioOnMount={Boolean(introHandoff?.allowAudio || userUnlockedAudio)}
          onCredits={() => {
            setIntroHandoff(null);
            setEntry('credits');
          }}
        />
      )}
      {entry === 'menu' && introHandoff && (
        <div className="broadcast-menu-fade" aria-hidden="true" onAnimationEnd={() => setIntroHandoff(null)} />
      )}
    </>
  );
}

function GameScreen({ developerControls, onReturn }: { developerControls: boolean; onReturn: (feedbackMeta?: FeedbackContextMeta) => void }) {
  const view = useSyncExternalStore(gameStore.subscribe, gameStore.getView);
  useEffect(() => { warmUpcomingSubject(view.caseIndex); }, [view.caseIndex]);
  useEffect(() => {
    syncShiftTimer(view, developerControls);
    persistShiftProgress(gameStore);
  }, [developerControls, view]);
  useEffect(() => {
    const flushSave = () => persistShiftProgress(gameStore);
    window.addEventListener('pagehide', flushSave);
    window.addEventListener('beforeunload', flushSave);
    return () => {
      window.removeEventListener('pagehide', flushSave);
      window.removeEventListener('beforeunload', flushSave);
    };
  }, []);
  const isEnding = view.phase === 'hidden_ending_dialogue' || view.phase === 'hidden_ending_finale'
    || view.phase === 'ending_credits' || view.phase === 'shift_complete';
  useEffect(() => {
    const slam = resolveHayesDeskSlam();
    void Promise.allSettled([decodeSprite(assetUrl(endingTitlePath)), ...(slam ? [decodeSprite(slam)] : [])]);
    const preload = () => preloadEndingAudio();
    window.addEventListener('pointerdown', preload, { once: true });
    window.addEventListener('keydown', preload, { once: true });
    return () => {
      window.removeEventListener('pointerdown', preload);
      window.removeEventListener('keydown', preload);
      stopRoomAmbience();
    };
  }, []);
  return (
    <>
      {isEnding
        ? <EndingSequence key={view.sessionId} store={gameStore} view={view} onReturn={onReturn} />
        : <ScreeningRoom store={gameStore} audioReady={developerControls} />}
      {DevPanel && developerControls && (
        <Suspense fallback={null}>
          <DevPanel store={gameStore} />
        </Suspense>
      )}
    </>
  );
}
