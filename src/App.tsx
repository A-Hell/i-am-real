import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { InterrogationScene } from './components/InterrogationScene';
import { DepartureFixture } from './components/DepartureFixture';
import { ExpressionFixture } from './components/ExpressionFixture';
import { MainMenu } from './components/MainMenu';
import { ScreeningRoom } from './components/ScreeningRoom';
import { decodeSprite, resolveDoor, resolveEnvironment } from './scene/assets';
import { getVisualFixture } from './scene/visualFixtures';
import { preloadMenuArtwork } from './scene/menuAssets';
import { gameStore } from './store';

const DevPanel = import.meta.env.DEV ? lazy(() => import('./components/DevPanel')) : null;

export default function App() {
  const search = import.meta.env.DEV ? new URLSearchParams(window.location.search) : null;
  if (search?.get('view') === 'departure') return <DepartureFixture />;
  if (search?.get('view') === 'expressions') return <ExpressionFixture />;
  if (search?.get('view') === 'game') return <GameScreen />;
  const fixture = search ? getVisualFixture(search) : null;
  return fixture ? (
    <main className="scene-viewport"><InterrogationScene {...fixture} /></main>
  ) : <GameEntry />;
}

function GameEntry() {
  const [entry, setEntry] = useState<'menu' | 'blackout' | 'game'>('menu');
  const game = useRef<HTMLDivElement | null>(null);
  useEffect(() => { void preloadMenuArtwork(); }, []);
  const warmRoom = useCallback(() => {
    const layers = [...resolveEnvironment('room'), ...resolveDoor('closed'),
      ...resolveEnvironment('chair'), ...resolveEnvironment('desk')];
    void Promise.allSettled(layers.map(decodeSprite));
  }, []);
  const revealRoom = useCallback(() => setEntry('blackout'), []);
  const finishOpening = useCallback(() => setEntry('game'), []);

  useEffect(() => {
    if (entry === 'game') game.current?.querySelector<HTMLButtonElement>('[aria-label="Call subject"]')?.focus({ preventScroll: true });
  }, [entry]);

  return (
    <>
      {entry !== 'menu' && (
        <div ref={element => {
          game.current = element;
          if (element) element.inert = entry !== 'game';
        }}>
          <GameScreen developerControls={entry === 'game'} />
        </div>
      )}
      {entry !== 'game' && <MainMenu onBegin={warmRoom} onCut={revealRoom} onComplete={finishOpening} />}
    </>
  );
}

function GameScreen({ developerControls = true }: { developerControls?: boolean }) {
  return (
    <>
      <ScreeningRoom store={gameStore} />
      {DevPanel && developerControls && (
        <Suspense fallback={null}>
          <DevPanel store={gameStore} />
        </Suspense>
      )}
    </>
  );
}
