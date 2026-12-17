import type { InterrogationSceneProps } from '../components/InterrogationScene';

const roomViews = {
  empty: { door: 'closed' },
  seated: { door: 'closed', subject: { id: 'mara', pose: 'neutral', label: 'Seated subject' } },
  'open-door': { door: 'open' },
} satisfies Record<string, InterrogationSceneProps>;

export function getVisualFixture(view: string | null): InterrogationSceneProps | null {
  if (view === 'seated') return roomViews.seated;
  if (view === 'open-door') return roomViews['open-door'];
  return view === 'empty' ? roomViews.empty : null;
}
