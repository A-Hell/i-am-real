import { useState } from 'react';
import type { CharacterSpriteStateFor } from '../contracts';
import { InterrogationScene } from './InterrogationScene';

const poses = ['neutral', 'irritated', 'relieved', 'shocked'] as const satisfies
  readonly CharacterSpriteStateFor<'mara'>[];

export function ExpressionFixture() {
  const [pose, setPose] = useState<(typeof poses)[number]>('neutral');
  return (
    <main className="scene-viewport" data-fixture="expressions">
      <InterrogationScene subject={{ id: 'mara', pose, label: 'Mara Ellis', blink: true }}
        overlays={
          <div className="expression-controls" role="group" aria-label="Mara expression fixture">
            {poses.map(frame => (
              <button type="button" key={frame} aria-pressed={pose === frame} onClick={() => setPose(frame)}>
                {frame}
              </button>
            ))}
          </div>
        } />
    </main>
  );
}
