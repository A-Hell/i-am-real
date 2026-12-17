import { InterrogationScene } from './components/InterrogationScene';
import { ScreeningRoom } from './components/ScreeningRoom';
import { getVisualFixture } from './scene/visualFixtures';
import { gameStore } from './store';

export default function App() {
  const fixture = import.meta.env.DEV
    ? getVisualFixture(new URLSearchParams(window.location.search).get('view'))
    : null;
  return fixture
    ? <main className="scene-viewport"><InterrogationScene {...fixture} /></main>
    : <ScreeningRoom store={gameStore} />;
}
