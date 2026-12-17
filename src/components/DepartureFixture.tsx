import { useCallback, useState } from 'react';
import type { InterrogationSceneProps } from './InterrogationScene';
import { InterrogationScene } from './InterrogationScene';

const subject = { id: 'mara', pose: 'departure', label: 'Mara Ellis' } satisfies InterrogationSceneProps['subject'];

export function DepartureFixture() {
  const [departing, setDeparting] = useState(true);
  const finishDeparture = useCallback(() => setDeparting(false), []);

  return (
    <main className="scene-viewport" data-fixture="departure">
      <InterrogationScene subject={departing ? subject : undefined}
        onDepartureComplete={departing ? finishDeparture : undefined}
        overlays={!departing && (
          <button className="departure-replay" type="button" onClick={() => setDeparting(true)}>Replay departure</button>
        )} />
    </main>
  );
}
