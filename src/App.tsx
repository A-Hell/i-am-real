import { lazy, Suspense } from 'react';
import { InterrogationScene } from './components/InterrogationScene';
import { DepartureFixture } from './components/DepartureFixture';
import { ExpressionFixture } from './components/ExpressionFixture';
import { ScreeningRoom } from './components/ScreeningRoom';
import { getVisualFixture } from './scene/visualFixtures';
import { gameStore } from './store';

const DevPanel = import.meta.env.DEV ? lazy(() => import('./components/DevPanel')) : null;

export default function App() {
  const search = import.meta.env.DEV ? new URLSearchParams(window.location.search) : null;
  if (search?.get('view') === 'departure') return <DepartureFixture />;
  if (search?.get('view') === 'expressions') return <ExpressionFixture />;
  const fixture = search ? getVisualFixture(search) : null;
  return fixture ? (
    <main className="scene-viewport"><InterrogationScene {...fixture} /></main>
  ) : (
    <>
      <ScreeningRoom store={gameStore} />
      {DevPanel && (
        <Suspense fallback={null}>
          <DevPanel store={gameStore} />
        </Suspense>
      )}
    </>
  );
}
