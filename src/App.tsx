import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { InterrogationScene } from './components/InterrogationScene';
import { DepartureFixture } from './components/DepartureFixture';
import { ExpressionFixture } from './components/ExpressionFixture';
import { MainMenu } from './components/MainMenu';
import { EndingSequence } from './components/EndingSequence';
import { ScreeningRoom } from './components/ScreeningRoom';
import { assetUrl, decodeSprite, resolveDoor, resolveEnvironment, resolveHayesDeskSlam } from './scene/assets';
import { preloadEndingAudio } from './scene/endingAudio';
import { stopRoomAmbience, unlockAudio } from './scene/audio';
import { preloadRecordedAudio } from './scene/recordedAudio';
import { getVisualFixture } from './scene/visualFixtures';
import { preloadMenuArtwork } from './scene/menuAssets';
import { gameStore } from './store';

const DevPanel = import.meta.env.DEV ? lazy(() => import('./components/DevPanel')) : null;

export default function App() {
  const search = import.meta.env.DEV ? new URLSearchParams(window.location.search) : null;
  if (search?.get('view') === 'departure') return <DepartureFixture />;
  if (search?.get('view') === 'expressions') return <ExpressionFixture />;
  if (search?.get('view') === 'game') return <GameEntry startInRoom />;
  const fixture = search ? getVisualFixture(search) : null;
  return fixture ? (
    <main className="scene-viewport"><InterrogationScene {...fixture} /></main>
  ) : <GameEntry />;
}

function GameEntry({ startInRoom = false }: { startInRoom?: boolean }) {
  const [entry, setEntry] = useState<'menu' | 'blackout' | 'game'>(startInRoom ? 'game' : 'menu');
  const game = useRef<HTMLDivElement | null>(null);
  useEffect(() => { void preloadMenuArtwork(); }, []);
  const warmRoom = useCallback(() => {
    preloadEndingAudio();
    const layers = [...resolveEnvironment('room'), ...resolveDoor('closed'),
      ...resolveEnvironment('chair'), ...resolveEnvironment('desk')];
    void Promise.allSettled(layers.map(decodeSprite));
  }, []);
  const revealRoom = useCallback(() => setEntry('blackout'), []);
  const finishOpening = useCallback(() => {
    unlockAudio();
    setEntry('game');
  }, []);
  const returnToMenu = useCallback(() => {
    if (gameStore.getView().phase !== 'shift_complete') return;
    if (gameStore.dispatch({ type: 'restart_session' }).accepted) setEntry('menu');
  }, []);

  useEffect(() => {
    preloadRecordedAudio();
    if (entry === 'game') game.current?.querySelector<HTMLButtonElement>('[aria-label="Call subject"]')?.focus({ preventScroll: true });
  }, [entry]);

  return (
    <>
      {entry !== 'menu' && (
        <div ref={element => {
          game.current = element;
          if (element) element.inert = entry !== 'game';
        }}>
          <GameScreen developerControls={entry === 'game'} onReturn={returnToMenu} />
        </div>
      )}
      {entry !== 'game' && <MainMenu onBegin={warmRoom} onCut={revealRoom} onComplete={finishOpening} />}
    </>
  );
}

function GameScreen({ developerControls, onReturn }: { developerControls: boolean; onReturn: () => void }) {
  const view = useSyncExternalStore(gameStore.subscribe, gameStore.getView);
  const isEnding = view.phase === 'hidden_ending_dialogue' || view.phase === 'hidden_ending_finale'
    || view.phase === 'ending_credits' || view.phase === 'shift_complete';
  useEffect(() => {
    const slam = resolveHayesDeskSlam();
    void Promise.allSettled([decodeSprite(assetUrl('branding/ending-title.svg')), ...(slam ? [decodeSprite(slam)] : [])]);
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
